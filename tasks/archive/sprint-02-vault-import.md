# Sprint 02 — Vault Import

**Goal:** Read the existing markdown vault, parse notes into SQLite, and display them inside the app  
**Start:** 2026-05-07  
**End:** 2026-05-07

---

## Todo

### Setup
- [x] Add `tauri-plugin-sql` to Cargo.toml + lib.rs + tauri.conf.json
- [x] Create `app/src/shared/db/schema.ts` — SQLite table definitions (vault_files)
- [x] Create `app/src/shared/db/client.ts` — DB singleton, migrations, queryVaultFiles helper
- [x] Create `app/src/shared/vault/useVaultFiles.ts` — shared hook for pages
- [ ] Install `gray-matter` for frontmatter parsing — *skipped: parsing done in Rust with serde_yaml*

### Import flow
- [x] Settings page "Import vault" button — triggers import after vault path is set
- [x] Create `app/src/shared/vault/importer.ts` — calls Rust `import_vault` command, batches upserts into SQLite, reports progress
- [x] Walk vault folders (00-Raw … 99-System) via Rust with `walkdir` + `serde_yaml`
- [x] Upsert each file into `vault_files` table (path, folder_type, title, frontmatter_json, body, modified_at)
- [x] Progress bar in Settings during import

### Pages connected
- [x] **Knowledge page** — left sidebar list + markdown viewer
- [x] **Templates page** — card grid + inline markdown viewer
- [x] **Projects page** — card grid with status filter + markdown viewer
- [x] **Archive page** — searchable chronological list + markdown viewer

### Vault writes
- [x] Create `app/src/shared/vault/writer.ts` — calls `write_vault_file` Tauri command + updates SQLite body
- [x] Add `write_vault_file` Tauri command in lib.rs (validates path is inside vault folder)

## Done

All Sprint 2 tasks complete. Vault import pipeline is functional end-to-end.

---

> Archived: move to `tasks/archive/` and remove from `tasks/active.md`.
