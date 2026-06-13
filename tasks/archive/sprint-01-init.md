# Sprint 01 — Init

**Goal:** Tauri+React scaffold, base routing, layout shell, theme, settings page with AI provider picker  
**Start:** 2026-05-07  
**End:** 2026-05-07

---

## ✅ Complete

- [x] Install Rust toolchain (via winget; `cargo 1.95.0`)
- [x] Scaffold Tauri 2 + React + TypeScript + Vite app in `app/`
- [x] Install all dependencies (Tailwind v4, React Router, Zustand, TanStack Query, Anthropic/OpenAI/Gemini SDKs, recharts, react-markdown, zod, react-hook-form)
- [x] Tailwind CSS v4 with full Stitch design token set (Manrope, Material Symbols, all Material Design 3 colors)
- [x] Layout shell: sidebar with 17 routes, Stitch-matching nav pills, topbar with AI search bar
- [x] Dashboard page — greeting, quick actions, 3 overview cards, AI nudge banner
- [x] Daily Planner page — colour-coded time-block grid, empty slot hover, Plan with AI button
- [x] Calendar page — interactive month grid with event dots, journal icons, today ring
- [x] Journal page — writing canvas, memory surface banner, mood/energy, private toggle, history panel + heatmap
- [x] Settings page — 3-provider picker (Claude ★, OpenAI, Gemini), API key + show/hide + save + test, vault path picker (native folder dialog via tauri-plugin-dialog)
- [x] AI Chat page — conversation sidebar, context chips, provider badge, connect-first empty state
- [x] Light/dark/system theme persisted via Zustand
- [x] tauri.conf.json: window title "My Planner", 1280×800 default, 900×600 min
- [x] Stitch prompt updated with all 17 pages (4 generated ✅, 13 ready to paste ⬜)
- [x] Zero TypeScript errors, clean Vite build, Rust `cargo check` passes
- [x] Project Starter Template scaffold: CLAUDE.md, docs/, tasks/, .context/, .env.example

---

> Sprint archived. Removed from `tasks/active.md`. See `tasks/archive/sprint-01-init.md`.
