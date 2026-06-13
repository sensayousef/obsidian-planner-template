use chrono::{Datelike, Duration, Local};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::Mutex;
use tauri::ipc::Channel;
use tauri::Manager;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use walkdir::WalkDir;

// ── Data types ────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultFile {
    pub path: String,
    pub folder_type: String,
    pub title: String,
    pub frontmatter_json: Option<String>,
    pub body: String,
    pub modified_at: i64,
}

// ── Managed state ─────────────────────────────────────────────────────────────

struct VaultState {
    files: Mutex<Vec<VaultFile>>,
}

// ── Claude CLI ────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "kind")]
pub enum ClaudeError {
    AuthRequired { message: String },
    BinaryMissing { message: String },
    CreditExhausted { message: String },
    Unknown { message: String },
}

impl ClaudeError {
    fn from_stderr(stderr: &str, fallback: &str) -> Self {
        let lower = stderr.to_lowercase();
        if lower.contains("not logged in")
            || lower.contains("please run")
            || lower.contains("login")
        {
            return ClaudeError::AuthRequired {
                message: format!(
                    "Not logged in to Claude. Open a terminal and run `claude` to complete login."
                ),
            };
        }
        if lower.contains("credit") || lower.contains("quota") || lower.contains("rate limit") {
            return ClaudeError::CreditExhausted {
                message: format!(
                    "Your Claude subscription's Agent credit is exhausted for this period."
                ),
            };
        }
        ClaudeError::Unknown {
            message: if stderr.trim().is_empty() {
                fallback.to_string()
            } else {
                stderr.to_string()
            },
        }
    }
}

fn claude_error_to_string(e: ClaudeError) -> String {
    serde_json::to_string(&e).unwrap_or_else(|_| {
        "{\"kind\":\"unknown\",\"message\":\"serialization failed\"}".to_string()
    })
}

fn build_claude_command() -> Command {
    // Use cmd.exe /C so Windows resolves the npm-installed claude.cmd wrapper via PATH.
    let mut cmd = Command::new("cmd.exe");
    cmd.arg("/C").arg("claude");
    // Scrub API key env vars — force subscription OAuth path
    cmd.env_remove("ANTHROPIC_API_KEY")
        .env_remove("ANTHROPIC_AUTH_TOKEN")
        .env("NO_COLOR", "1");
    cmd
}

/// Applies optional model selection and vault directory access to a Claude CLI command.
/// - `model`: alias like "sonnet", "haiku", "opus" → passed as `--model`
/// - `vault_path`: when set, grants Claude Read/Write/Edit tool access to the vault,
///   auto-approving edits so non-interactive mode never stalls waiting for confirmation.
fn apply_cli_options(cmd: &mut Command, model: Option<&str>, vault_path: Option<&str>) {
    if let Some(m) = model.filter(|s| !s.is_empty()) {
        cmd.arg("--model").arg(m);
    }
    if let Some(vp) = vault_path.filter(|s| !s.is_empty()) {
        let resolved = resolve_path(vp);
        cmd.arg("--add-dir")
            .arg(&resolved)
            .arg("--allowedTools")
            .arg("Read,Write,Edit")
            .arg("--permission-mode")
            .arg("acceptEdits")
            .arg("--append-system-prompt")
            .arg(format!(
                "You have direct Read/Write/Edit file access to the vault at {resolved}. \
                 Use these tools freely to add tasks, create notes, edit daily files, \
                 and plan ahead across multiple days. Daily notes live under '01 - Daily/' \
                 with filenames like YYYY-MM-DD.md."
            ));
    }
}

/// Reads a vault file's content from disk so it can be embedded directly in the
/// prompt. We deliberately do NOT hand Claude CLI an `@path` reference: that
/// triggers Claude CLI's interactive file-read permission prompt, which in
/// non-interactive `-p` mode is emitted as plain text ("grant permission to
/// read that file") and surfaced to the user as an AI message. Reading the file
/// ourselves keeps the permission system out of the loop entirely.
/// `resolve_path` translates Windows-style paths to WSL mount paths when needed.
fn read_vault_content(vault_file: Option<&str>) -> Option<String> {
    vault_file
        .filter(|path| !path.is_empty())
        .and_then(|path| fs::read_to_string(resolve_path(path)).ok())
}

fn build_prompt_with_vault(prompt: &str, vault_content: Option<&str>) -> String {
    match vault_content {
        Some(content) if !content.is_empty() => {
            format!("Vault context:\n\n```\n{content}\n```\n\n{prompt}")
        }
        _ => prompt.to_string(),
    }
}

#[tauri::command]
async fn claude_invoke(
    prompt: String,
    vault_file: Option<String>,
    model: Option<String>,
    vault_path: Option<String>,
) -> Result<String, String> {
    let vault_content = read_vault_content(vault_file.as_deref());
    let full_prompt = build_prompt_with_vault(&prompt, vault_content.as_deref());

    let mut cmd = build_claude_command();
    apply_cli_options(&mut cmd, model.as_deref(), vault_path.as_deref());
    // Pass the prompt via stdin to avoid Windows cmd.exe argument length limits
    // (~8191 chars) and special-character mangling from markdown/quotes in the prompt.
    // `claude -p` with no positional prompt argument reads the prompt from stdin.
    cmd.arg("-p");
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let mut child = cmd.spawn().map_err(|e| {
        claude_error_to_string(ClaudeError::Unknown {
            message: format!("Failed to spawn claude: {e}"),
        })
    })?;

    // Write prompt to stdin then close the pipe (EOF signals end of input).
    if let Some(mut stdin) = child.stdin.take() {
        use tokio::io::AsyncWriteExt;
        let _ = stdin.write_all(full_prompt.as_bytes()).await;
    }

    let output = child.wait_with_output().await.map_err(|e| {
        claude_error_to_string(ClaudeError::Unknown {
            message: format!("Failed to wait for claude: {e}"),
        })
    })?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(claude_error_to_string(ClaudeError::from_stderr(
            &stderr,
            "Claude CLI failed with no stderr output.",
        )));
    }

    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

#[tauri::command]
async fn claude_stream(
    prompt: String,
    vault_file: Option<String>,
    model: Option<String>,
    vault_path: Option<String>,
    on_event: Channel<String>,
) -> Result<(), String> {
    let vault_content = read_vault_content(vault_file.as_deref());
    let full_prompt = build_prompt_with_vault(&prompt, vault_content.as_deref());

    let mut cmd = build_claude_command();
    apply_cli_options(&mut cmd, model.as_deref(), vault_path.as_deref());
    cmd.arg("-p")
        .arg("--output-format")
        .arg("stream-json")
        .arg("--verbose");
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let mut child = cmd.spawn().map_err(|e| {
        claude_error_to_string(ClaudeError::Unknown {
            message: format!("Failed to spawn claude: {e}"),
        })
    })?;

    // Write prompt to stdin then close the pipe — process begins once it receives EOF.
    if let Some(mut stdin) = child.stdin.take() {
        use tokio::io::AsyncWriteExt;
        let _ = stdin.write_all(full_prompt.as_bytes()).await;
    }

    let stdout = child.stdout.take().ok_or_else(|| {
        claude_error_to_string(ClaudeError::Unknown {
            message: "Failed to capture stdout".to_string(),
        })
    })?;

    let stderr = child.stderr.take().ok_or_else(|| {
        claude_error_to_string(ClaudeError::Unknown {
            message: "Failed to capture stderr".to_string(),
        })
    })?;

    // Drain stderr concurrently — prevents pipe-full deadlock and captures
    // error messages that Claude writes before exiting non-zero.
    let stderr_handle = tokio::spawn(async move {
        use tokio::io::AsyncReadExt;
        let mut buf = String::new();
        let _ = BufReader::new(stderr).read_to_string(&mut buf).await;
        buf
    });

    let mut lines = BufReader::new(stdout).lines();
    while let Ok(Some(line)) = lines.next_line().await {
        if line.trim().is_empty() {
            continue;
        }
        let _ = on_event.send(line);
    }

    let status = child.wait().await.map_err(|e| {
        claude_error_to_string(ClaudeError::Unknown {
            message: format!("Failed to wait for claude: {e}"),
        })
    })?;

    let stderr_output = stderr_handle.await.unwrap_or_default();

    if !status.success() {
        return Err(claude_error_to_string(ClaudeError::from_stderr(
            &stderr_output,
            "Claude CLI streaming failed.",
        )));
    }

    Ok(())
}

#[tauri::command]
async fn claude_debug() -> Result<String, String> {
    // Returns raw stdout + stderr from a minimal claude invocation for diagnostics.
    // Uses the same stdin-pipe path as the real send to verify the full pipeline.
    let mut cmd = Command::new("cmd.exe");
    cmd.arg("/C")
        .arg("claude")
        .arg("-p")
        .arg("--output-format")
        .arg("stream-json")
        .arg("--verbose");
    cmd.env_remove("ANTHROPIC_API_KEY")
        .env_remove("ANTHROPIC_AUTH_TOKEN")
        .env("NO_COLOR", "1");
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let mut child = cmd.spawn().map_err(|e| format!("spawn failed: {e}"))?;

    if let Some(mut stdin) = child.stdin.take() {
        use tokio::io::AsyncWriteExt;
        let _ = stdin.write_all(b"say hi").await;
    }

    let output = child
        .wait_with_output()
        .await
        .map_err(|e| format!("wait failed: {e}"))?;
    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    let status = output.status.code().unwrap_or(-1);
    Ok(format!(
        "EXIT:{status}\nSTDOUT_BYTES:{}\nSTDOUT:{stdout}\nSTDERR:{stderr}",
        stdout.len()
    ))
}

#[tauri::command]
async fn claude_check_status() -> Result<bool, String> {
    // Checks if `claude` is reachable via cmd.exe on Windows PATH.
    // Login status is verified lazily on the first actual call.
    let output = Command::new("cmd.exe")
        .arg("/C")
        .arg("claude")
        .arg("--version")
        .output()
        .await;
    Ok(output.map(|o| o.status.success()).unwrap_or(false))
}

// ── Vault walking ─────────────────────────────────────────────────────────────

fn folder_type(name: &str) -> Option<&'static str> {
    match name {
        "00 - Raw" => Some("raw"),
        "01 - Daily" => Some("daily"),
        "02 - Projects" => Some("projects"),
        "03 - Areas" => Some("areas"),
        "04 - Knowledge" => Some("knowledge"),
        "05 - Archive" => Some("archive"),
        "06 - Workouts" => Some("workouts"),
        "07 - Nutrition" => Some("nutrition"),
        "90 - Templates" => Some("templates"),
        "99 - System" => Some("system"),
        _ => None,
    }
}

fn folder_type_from_path(path: &str) -> &'static str {
    if path.contains("01 - Daily") {
        "daily"
    } else if path.contains("02 - Projects") {
        "projects"
    } else if path.contains("03 - Areas") {
        "areas"
    } else if path.contains("04 - Knowledge") {
        "knowledge"
    } else if path.contains("05 - Archive") {
        "archive"
    } else if path.contains("06 - Workouts") {
        "workouts"
    } else if path.contains("07 - Nutrition") {
        "nutrition"
    } else if path.contains("90 - Templates") {
        "templates"
    } else if path.contains("99 - System") {
        "system"
    } else if path.contains("00 - Raw") {
        "raw"
    } else {
        "unknown"
    }
}

fn parse_frontmatter(content: &str) -> (Option<String>, String) {
    let content = content.trim_start();
    if !content.starts_with("---") {
        return (None, content.to_string());
    }
    let rest = &content[3..];
    if let Some(end) = rest.find("\n---") {
        let yaml = &rest[..end];
        let body = rest[end + 4..].trim_start().to_string();
        match serde_yaml::from_str::<serde_json::Value>(yaml) {
            Ok(val) => (Some(serde_json::to_string(&val).unwrap_or_default()), body),
            Err(_) => (None, body),
        }
    } else {
        (None, content.to_string())
    }
}

fn resolve_path(vault_path: &str) -> String {
    // Translate Windows-style paths (C:\foo) to WSL mount paths (/mnt/c/foo)
    if cfg!(target_os = "linux") {
        let p = vault_path.trim();
        if p.len() >= 3 {
            let bytes = p.as_bytes();
            if bytes[1] == b':' && (bytes[2] == b'\\' || bytes[2] == b'/') {
                let drive = (bytes[0] as char).to_lowercase().to_string();
                let rest = p[3..].replace('\\', "/");
                return format!("/mnt/{}/{}", drive, rest);
            }
        }
    }
    vault_path.to_string()
}

fn walk_vault(vault_path: &str) -> Result<Vec<VaultFile>, String> {
    let resolved = resolve_path(vault_path);
    let vault_path = resolved.as_str();
    let base = Path::new(vault_path);
    if !base.exists() {
        return Err(format!("Vault path does not exist: {vault_path}"));
    }

    let targets = [
        "00 - Raw",
        "01 - Daily",
        "02 - Projects",
        "03 - Areas",
        "04 - Knowledge",
        "05 - Archive",
        "06 - Workouts",
        "07 - Nutrition",
        "90 - Templates",
        "99 - System",
    ];

    let mut files = Vec::new();

    for folder in &targets {
        let dir = base.join(folder);
        if !dir.exists() {
            continue;
        }
        let ftype = folder_type(folder).unwrap_or("unknown");

        for entry in WalkDir::new(&dir)
            .follow_links(false)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| e.file_type().is_file())
        {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("md") {
                continue;
            }

            let content = match fs::read_to_string(path) {
                Ok(c) => c,
                Err(_) => continue,
            };

            let modified_at = file_modified_at(path);
            let (frontmatter_json, body) = parse_frontmatter(&content);

            let title = frontmatter_json
                .as_deref()
                .and_then(|fm| serde_json::from_str::<serde_json::Value>(fm).ok())
                .and_then(|v| v.get("title")?.as_str().map(String::from))
                .unwrap_or_else(|| {
                    path.file_stem()
                        .and_then(|s| s.to_str())
                        .unwrap_or("Untitled")
                        .to_string()
                });

            files.push(VaultFile {
                path: path.to_string_lossy().to_string(),
                folder_type: ftype.to_string(),
                title,
                frontmatter_json,
                body,
                modified_at,
            });
        }
    }

    Ok(files)
}

// ── Shared helpers ────────────────────────────────────────────────────────────

/// Returns the unix-seconds mtime of a file, or 0 on error.
fn file_modified_at(path: &Path) -> i64 {
    path.metadata()
        .and_then(|m| m.modified())
        .map(|t| {
            t.duration_since(std::time::UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs() as i64
        })
        .unwrap_or(0)
}

/// Verifies that `file_path` (which may not yet exist) is inside `vault_canon`.
/// Uses the parent directory for the check when the file doesn't exist yet.
fn guard_vault_path(vault_canon: &Path, file_path: &Path) -> Result<(), String> {
    let check = if file_path.exists() {
        file_path.canonicalize().map_err(|e| e.to_string())?
    } else {
        let parent = file_path.parent().ok_or("No parent directory")?;
        parent
            .canonicalize()
            .unwrap_or_else(|_| parent.to_path_buf())
            .join(file_path.file_name().ok_or("No filename")?)
    };
    if !check.starts_with(vault_canon) {
        return Err("Path is outside the vault directory".to_string());
    }
    Ok(())
}

/// Builds a VaultFile from a resolved path string and file content.
fn build_vault_file(resolved_path: &str, file_path: &Path, content: &str) -> VaultFile {
    let modified_at = file_modified_at(file_path);
    let (frontmatter_json, body) = parse_frontmatter(content);
    let ftype = folder_type_from_path(resolved_path);
    let title = frontmatter_json
        .as_deref()
        .and_then(|fm| serde_json::from_str::<serde_json::Value>(fm).ok())
        .and_then(|v| v.get("title")?.as_str().map(String::from))
        .unwrap_or_else(|| {
            file_path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("Untitled")
                .to_string()
        });
    VaultFile {
        path: resolved_path.to_string(),
        folder_type: ftype.to_string(),
        title,
        frontmatter_json,
        body,
        modified_at,
    }
}

/// Upserts `entry` into the in-memory vault index and persists the snapshot.
fn upsert_and_persist(
    state: &VaultState,
    app: &tauri::AppHandle,
    entry: VaultFile,
) -> Result<(), String> {
    {
        let mut files = state.files.lock().unwrap();
        if let Some(existing) = files.iter_mut().find(|f| f.path == entry.path) {
            *existing = entry;
        } else {
            files.push(entry);
        }
    }
    let snapshot = state.files.lock().unwrap().clone();
    let idx = index_path(app)?;
    persist(&idx, &snapshot)
}

/// Returns the canonicalized vault path.
fn canonicalize_vault(resolved_vault: &str) -> Result<PathBuf, String> {
    Path::new(resolved_vault)
        .canonicalize()
        .map_err(|e| format!("Invalid vault path: {e}"))
}

// ── Persistence ───────────────────────────────────────────────────────────────

fn index_path(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("vault_index.json"))
}

// Write to a .tmp file then atomically rename — crash-safe on all platforms
// when source and destination are on the same filesystem (always true here).
fn persist(path: &Path, files: &[VaultFile]) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string(files).map_err(|e| e.to_string())?;
    let tmp = path.with_extension("tmp");
    fs::write(&tmp, &json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, path).map_err(|e| e.to_string())?;
    Ok(())
}

// ── Tauri commands ────────────────────────────────────────────────────────────

#[tauri::command]
fn import_vault(
    app: tauri::AppHandle,
    state: tauri::State<'_, VaultState>,
    vault_path: String,
) -> Result<usize, String> {
    let files = walk_vault(&vault_path)?;
    let count = files.len();

    let idx = index_path(&app)?;
    persist(&idx, &files)?;

    *state.files.lock().unwrap() = files;
    Ok(count)
}

#[tauri::command]
fn get_vault_files(state: tauri::State<'_, VaultState>, folder_type: String) -> Vec<VaultFile> {
    let mut result: Vec<VaultFile> = state
        .files
        .lock()
        .unwrap()
        .iter()
        .filter(|f| f.folder_type == folder_type)
        .cloned()
        .collect();
    result.sort_by(|a, b| a.title.cmp(&b.title));
    result
}

#[tauri::command]
fn read_vault_file(path: String) -> Result<String, String> {
    let path = resolve_path(&path);
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn write_vault_file(
    app: tauri::AppHandle,
    state: tauri::State<'_, VaultState>,
    path: String,
    content: String,
    vault_path: String,
) -> Result<(), String> {
    let resolved_vault = resolve_path(&vault_path);
    let resolved_path = resolve_path(&path);
    let vault_canon = canonicalize_vault(&resolved_vault)?;

    let file_path = Path::new(&resolved_path);
    guard_vault_path(&vault_canon, file_path)?;

    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(file_path, &content).map_err(|e| e.to_string())?;

    let entry = build_vault_file(&resolved_path, file_path, &content);
    upsert_and_persist(&state, &app, entry)
}

#[tauri::command]
fn delete_vault_file(
    app: tauri::AppHandle,
    state: tauri::State<'_, VaultState>,
    path: String,
    vault_path: String,
) -> Result<(), String> {
    let resolved_vault = resolve_path(&vault_path);
    let resolved_path = resolve_path(&path);
    let vault_canon = canonicalize_vault(&resolved_vault)?;

    let file_path = Path::new(&resolved_path);
    if !file_path.exists() {
        return Err("File does not exist".to_string());
    }
    let file_canon = file_path.canonicalize().map_err(|e| e.to_string())?;
    if !file_canon.starts_with(&vault_canon) {
        return Err("Path is outside the vault directory".to_string());
    }

    fs::remove_file(file_path).map_err(|e| e.to_string())?;

    {
        let mut files = state.files.lock().unwrap();
        files.retain(|f| f.path != resolved_path);
    }

    let snapshot = state.files.lock().unwrap().clone();
    let idx = index_path(&app)?;
    persist(&idx, &snapshot)
}

/// Appends a task checkbox line to the `## Tasks` section of a daily note.
/// Path guard: only writes to `01 - Daily/` — no other vault paths.
/// Creates the file if it doesn't exist.
#[tauri::command]
fn add_task(
    app: tauri::AppHandle,
    state: tauri::State<'_, VaultState>,
    date: String,
    task: String,
    vault_path: String,
) -> Result<String, String> {
    let resolved_vault = resolve_path(&vault_path);
    let vault_base = Path::new(&resolved_vault);
    let vault_canon = canonicalize_vault(&resolved_vault)?;

    // Build the target path: <vault>/01 - Daily/<date>.md
    let file_path_buf = vault_base.join(format!("01 - Daily/{date}.md"));
    let file_path_str = file_path_buf.to_string_lossy().to_string();
    let file_path = file_path_buf.as_path();

    // Path guard — must be inside <vault>/01 - Daily/
    let daily_dir = vault_canon.join("01 - Daily");
    let check = if file_path.exists() {
        file_path.canonicalize().map_err(|e| e.to_string())?
    } else {
        let parent = file_path.parent().ok_or("No parent directory")?;
        parent
            .canonicalize()
            .unwrap_or_else(|_| parent.to_path_buf())
            .join(file_path.file_name().ok_or("No filename")?)
    };
    if !check.starts_with(&daily_dir) {
        return Err("add_task may only write to 01 - Daily/".to_string());
    }

    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }

    // Read existing content; scaffold a proper daily template for new files
    let existing = if file_path.exists() {
        fs::read_to_string(file_path).map_err(|e| e.to_string())?
    } else {
        format!("---\ntype: daily\ndate: {date}\n---\n\n## Tasks\n\n## Journal\n\n")
    };

    let task_line = format!("- [ ] {task}");
    let new_content = upsert_task_section(&existing, &task_line);

    fs::write(file_path, &new_content).map_err(|e| e.to_string())?;

    let entry = build_vault_file(&file_path_str, file_path, &new_content);
    upsert_and_persist(&state, &app, entry)?;

    Ok(date)
}

/// Inserts `task_line` into the `## Tasks` section, creating the section if absent.
fn upsert_task_section(content: &str, task_line: &str) -> String {
    const HEADER: &str = "## Tasks";

    if let Some(start) = content.find(HEADER) {
        // Find the end of the Tasks section (next `##` header or end of file)
        let after_header = start + HEADER.len();
        let section_end = content[after_header..]
            .find("\n## ")
            .map(|i| after_header + i)
            .unwrap_or(content.len());

        let before = &content[..section_end];
        let after = &content[section_end..];
        format!("{before}\n{task_line}{after}")
    } else {
        // Append a new Tasks section at the end
        let trimmed = content.trim_end();
        if trimmed.is_empty() {
            format!("{HEADER}\n{task_line}\n")
        } else {
            format!("{trimmed}\n\n{HEADER}\n{task_line}\n")
        }
    }
}

/// Pre-creates daily note files for today through today + `days_ahead`.
/// Skips any file that already exists. Each new file gets proper frontmatter + section skeleton.
#[tauri::command]
fn ensure_daily_notes(
    app: tauri::AppHandle,
    state: tauri::State<'_, VaultState>,
    vault_path: String,
    days_ahead: u32,
) -> Result<u32, String> {
    let resolved_vault = resolve_path(&vault_path);
    let daily_dir = Path::new(&resolved_vault).join("01 - Daily");
    fs::create_dir_all(&daily_dir).map_err(|e| e.to_string())?;

    let today = Local::now().date_naive();
    let mut created = 0u32;
    let mut new_files: Vec<VaultFile> = Vec::new();

    for offset in 0..=(days_ahead as i64) {
        let date = today + Duration::days(offset);
        let date_str = format!("{:04}-{:02}-{:02}", date.year(), date.month(), date.day());
        let file_path = daily_dir.join(format!("{date_str}.md"));

        if file_path.exists() {
            continue;
        }

        let content =
            format!("---\ntype: daily\ndate: {date_str}\n---\n\n## Tasks\n\n## Journal\n\n");
        fs::write(&file_path, &content).map_err(|e| e.to_string())?;

        let modified_at = file_modified_at(&file_path);
        let fm_json = format!(r#"{{"type":"daily","date":"{date_str}"}}"#);
        new_files.push(VaultFile {
            path: file_path.to_string_lossy().to_string(),
            folder_type: "daily".to_string(),
            title: date_str,
            frontmatter_json: Some(fm_json),
            body: "## Tasks\n\n## Journal\n\n".to_string(),
            modified_at,
        });
        created += 1;
    }

    if !new_files.is_empty() {
        let mut files = state.files.lock().unwrap();
        for f in new_files {
            if !files.iter().any(|e| e.path == f.path) {
                files.push(f);
            }
        }
        drop(files);
        let snapshot = state.files.lock().unwrap().clone();
        let idx = index_path(&app)?;
        persist(&idx, &snapshot)?;
    }

    Ok(created)
}

/// Moves a vault file to a new path (rename / move across folders).
/// Both source and destination must be inside the vault.
#[tauri::command]
fn rename_vault_file(
    app: tauri::AppHandle,
    state: tauri::State<'_, VaultState>,
    old_path: String,
    new_path: String,
    vault_path: String,
) -> Result<(), String> {
    let resolved_vault = resolve_path(&vault_path);
    let resolved_old = resolve_path(&old_path);
    let resolved_new = resolve_path(&new_path);
    let vault_canon = canonicalize_vault(&resolved_vault)?;

    let old_file = Path::new(&resolved_old);
    if !old_file.exists() {
        return Err("Source file does not exist".to_string());
    }
    let old_canon = old_file.canonicalize().map_err(|e| e.to_string())?;
    if !old_canon.starts_with(&vault_canon) {
        return Err("Source path is outside the vault".to_string());
    }

    let new_file = Path::new(&resolved_new);
    guard_vault_path(&vault_canon, new_file)
        .map_err(|_| "Destination path is outside the vault".to_string())?;

    if let Some(parent) = new_file.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::rename(old_file, new_file).map_err(|e| e.to_string())?;

    let content = fs::read_to_string(new_file).unwrap_or_default();
    let entry = build_vault_file(&resolved_new, new_file, &content);

    {
        let mut files = state.files.lock().unwrap();
        files.retain(|f| f.path != resolved_old);
        files.push(entry);
    }

    let snapshot = state.files.lock().unwrap().clone();
    let idx = index_path(&app)?;
    persist(&idx, &snapshot)
}

// ── App entry point ───────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(VaultState {
            files: Mutex::new(Vec::new()),
        })
        .setup(|app| {
            // Load persisted vault index synchronously before the window opens
            if let Ok(idx) = index_path(app.handle()) {
                if let Ok(content) = fs::read_to_string(&idx) {
                    if let Ok(files) = serde_json::from_str::<Vec<VaultFile>>(&content) {
                        *app.state::<VaultState>().files.lock().unwrap() = files;
                    }
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            import_vault,
            get_vault_files,
            read_vault_file,
            write_vault_file,
            delete_vault_file,
            add_task,
            ensure_daily_notes,
            rename_vault_file,
            claude_invoke,
            claude_stream,
            claude_check_status,
            claude_debug,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
