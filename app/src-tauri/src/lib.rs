use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use std::sync::Mutex;
use tauri::Manager;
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

// ── Vault walking ─────────────────────────────────────────────────────────────

fn folder_type(name: &str) -> Option<&'static str> {
    match name {
        "00 - Raw" => Some("raw"),
        "01 - Daily" => Some("daily"),
        "02 - Projects" => Some("projects"),
        "03 - Areas" => Some("areas"),
        "04 - Knowledge" => Some("knowledge"),
        "05 - Archive" => Some("archive"),
        "90 - Templates" => Some("templates"),
        "99 - System" => Some("system"),
        _ => None,
    }
}

fn folder_type_from_path(path: &str) -> &'static str {
    if path.contains("01 - Daily") { "daily" }
    else if path.contains("02 - Projects") { "projects" }
    else if path.contains("03 - Areas") { "areas" }
    else if path.contains("04 - Knowledge") { "knowledge" }
    else if path.contains("05 - Archive") { "archive" }
    else if path.contains("90 - Templates") { "templates" }
    else if path.contains("99 - System") { "system" }
    else if path.contains("00 - Raw") { "raw" }
    else { "unknown" }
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

            let modified_at = path
                .metadata()
                .and_then(|m| m.modified())
                .map(|t| {
                    t.duration_since(std::time::UNIX_EPOCH)
                        .unwrap_or_default()
                        .as_secs() as i64
                })
                .unwrap_or(0);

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
fn get_vault_files(
    state: tauri::State<'_, VaultState>,
    folder_type: String,
) -> Vec<VaultFile> {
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
    let vault_canon = Path::new(&resolved_vault)
        .canonicalize()
        .map_err(|e| format!("Invalid vault path: {e}"))?;

    let file_path = Path::new(&resolved_path);

    let check = if file_path.exists() {
        file_path.canonicalize().map_err(|e| e.to_string())?
    } else {
        let parent = file_path.parent().ok_or("No parent directory")?;
        parent
            .canonicalize()
            .unwrap_or_else(|_| parent.to_path_buf())
            .join(file_path.file_name().ok_or("No filename")?)
    };

    if !check.starts_with(&vault_canon) {
        return Err("Path is outside the vault directory".to_string());
    }

    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(file_path, &content).map_err(|e| e.to_string())?;

    // Upsert the written file into the in-memory vault index so history updates immediately.
    let modified_at = file_path
        .metadata()
        .and_then(|m| m.modified())
        .map(|t| t.duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs() as i64)
        .unwrap_or(0);

    let (frontmatter_json, body) = parse_frontmatter(&content);
    let ftype = folder_type_from_path(&resolved_path);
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

    let new_entry = VaultFile {
        path: resolved_path.clone(),
        folder_type: ftype.to_string(),
        title,
        frontmatter_json,
        body,
        modified_at,
    };

    {
        let mut files = state.files.lock().unwrap();
        if let Some(existing) = files.iter_mut().find(|f| f.path == resolved_path) {
            *existing = new_entry;
        } else {
            files.push(new_entry);
        }
    }

    let snapshot = state.files.lock().unwrap().clone();
    let idx = index_path(&app)?;
    persist(&idx, &snapshot)?;

    Ok(())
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
    let vault_canon = Path::new(&resolved_vault)
        .canonicalize()
        .map_err(|e| format!("Invalid vault path: {e}"))?;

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
    persist(&idx, &snapshot)?;

    Ok(())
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
