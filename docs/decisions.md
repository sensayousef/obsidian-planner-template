# Decision Log

> Append-only. Each entry is an Architecture Decision Record (ADR).
> Never edit past entries — add new ones when decisions change.

## Format
```
### [YYYY-MM-DD] Decision title
**Context:** Why this choice was needed  
**Decision:** What was chosen  
**Alternatives:** What was ruled out and why  
**Consequences:** What this enables or constrains
```

---

### [2026-05-07] Feature-based folder structure
**Context:** Type-based folders (components/, hooks/, utils/) become unnavigable past ~20 files  
**Decision:** Organize by domain: `app/src/features/{domain}/`, shared code in `app/src/shared/`  
**Alternatives:** Type-based flat folders — ruled out because they scatter one feature across many folders  
**Consequences:** Each feature is self-contained; new developers find everything for a domain in one place

### [2026-05-07] Tauri 2 as desktop shell
**Context:** Need a distributable PC app, non-tech users, small installer, low RAM  
**Decision:** Tauri 2 (Rust + WebView) wrapping React frontend  
**Alternatives:** Electron (too heavy, ~100MB installer); pure web/PWA (no OS keychain, no offline SQLite)  
**Consequences:** ~10MB installer, uses OS WebView, Rust needed for build — tradeoff is Rust toolchain dependency for developers

### [2026-05-07] Local SQLite + markdown vault as dual storage
**Context:** Privacy-first, offline-first; existing markdown vault should not be lost  
**Decision:** SQLite is the fast query index; markdown vault files are the portable source of truth. Saves write markdown first, then upsert SQLite.  
**Alternatives:** SQLite only (loses portability/Obsidian compat); markdown only (too slow to query)  
**Consequences:** Two storage layers to keep in sync; import job needed on first launch

### [2026-05-07] Multi-provider AI with BYOK
**Context:** Users on Claude Pro/Max, ChatGPT, or Gemini should not be locked in; zero cost to ship  
**Decision:** Support Anthropic Claude (recommended), OpenAI, Google Gemini. User provides API key stored in OS keychain. Attempt Anthropic OAuth sign-in for Pro/Max users.  
**Alternatives:** Single provider only — ruled out because it limits adoption; hosted proxy — ruled out due to infra/billing complexity at launch  
**Consequences:** Must maintain provider abstraction layer; OpenAI and Gemini ChatGPT/Gemini Advanced subscriptions do NOT grant API access (API key required for all three)

### [2026-05-07] Journal as primary AI memory layer
**Context:** AI assistants feel generic without user context; journaling is the most natural way to capture that context  
**Decision:** Journal entries are stored as markdown in `01 - Daily/` and indexed in SQLite. A weekly background job (powered by the chosen AI) compresses entries into structured `journal_insights`. Insights + last 7 days of non-private entries are always in the AI system prompt.  
**Alternatives:** Manual "about me" profile form — simpler, but static and quickly stale; vector embedding store — more powerful but overkill for single-user local app  
**Consequences:** AI gets progressively smarter about the user over time; privacy controls required (private flag per entry, global AI memory toggle)
