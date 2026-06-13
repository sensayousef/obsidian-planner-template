# Sprint 4 — Full Test Protocol

> Work through each section top-to-bottom. Mark each item ✅ pass or ❌ fail + what you saw.
> Pre-condition for everything: **Settings → Import vault** must show green "X notes imported."

---

## 0. Pre-flight

| # | Check | Result |
|---|-------|--------|
| 0.1 | App launches without a blank/error screen | |
| 0.2 | Settings → Vault Location shows the correct path | |
| 0.3 | Click "Import vault" → green success message appears | |
| 0.4 | Settings → AI Provider → Gemini key saved (shows "Saved!") | |

---

## 1. Dashboard — real stats

| # | Check | Result |
|---|-------|--------|
| 1.1 | Stats bar shows streak / entries / active projects (non-zero if vault has data) | |
| 1.2 | "Recent Journal Entries" card lists up to 3 real entries with date + mood/energy badges | |
| 1.3 | "Today's Tasks" card shows tasks from today's daily note (or "No tasks yet" if none) | |
| 1.4 | Clicking a checkbox in Today's Tasks toggles it and changes color | |
| 1.5 | Navigate to Journal, write an entry with mood + energy, save → return to Dashboard → "Today's Journal" card now shows mood/energy badges instead of the quote | |
| 1.6 | Streak increments by 1 after writing today's entry (or stays at ≥1) | |

---

## 2. Note creation — Knowledge

| # | Check | Result |
|---|-------|--------|
| 2.1 | Knowledge page loads showing sidebar + viewer | |
| 2.2 | Click **"New"** button in sidebar header → modal appears | |
| 2.3 | Modal: enter a title and some tags (comma-separated), click Create | |
| 2.4 | Modal closes, new note appears in sidebar list immediately (no manual re-import) | |
| 2.5 | Click the new note → viewer shows the title heading | |
| 2.6 | Click **"Edit"** button → viewer swaps to a textarea | |
| 2.7 | Type some text, click **Save** → viewer returns to read mode showing the new text | |
| 2.8 | Open Obsidian (or any editor) and verify the file exists at `04 - Knowledge/<slug>.md` with correct frontmatter | |

---

## 3. Note creation — Projects

| # | Check | Result |
|---|-------|--------|
| 3.1 | Projects page shows **"New project"** button in header | |
| 3.2 | Click it → modal with title + status selector (Active / On hold / Done) | |
| 3.3 | Create a project with status "Active" → card appears in grid immediately | |
| 3.4 | Open the project card → detail view shown | |
| 3.5 | Click **"Edit"** → textarea with body | |
| 3.6 | Type content, Save → returns to read view | |
| 3.7 | Filter bar: click "Active" → only active projects shown; click "All" → all shown | |

---

## 4. Daily page — Tasks

| # | Check | Result |
|---|-------|--------|
| 4.1 | Navigate to **Daily** → Tasks section appears above the journal area | |
| 4.2 | Type a task in "Add a task…" input, press Enter → task appears in the list | |
| 4.3 | Add 3 tasks → progress bar shows "0 / 3 done" | |
| 4.4 | Click a checkbox → task gets strikethrough + dimmed, progress bar updates | |
| 4.5 | Complete all tasks → progress bar fills to 100% | |
| 4.6 | Hover a task → delete (×) button appears; click it → task removed | |
| 4.7 | Navigate to previous day (← chevron) → that day's tasks shown separately | |
| 4.8 | Return to today → today's tasks still intact | |
| 4.9 | Open the daily note file in a text editor → tasks appear as `- [ ] text` / `- [x] text` markdown | |

---

## 5. Weekly Review

| # | Check | Result |
|---|-------|--------|
| 5.1 | Navigate to **Weekly Rev.** → current week (Mon–Sun) shown with correct dates | |
| 5.2 | Days with journal entries show mood/energy badges and an excerpt | |
| 5.3 | Stats row shows: entries written / 7, avg mood, avg energy, active projects count | |
| 5.4 | Click **←** → previous week loads; click **This week** → returns to current | |
| 5.5 | "Compress week" button is enabled (not greyed out) — requires API key from step 0.4 | |
| 5.6 | Click "Compress week" → loading state shown ("Compressing…") | |
| 5.7 | Summary appears in scrollable box labelled "WEEK SUMMARY — SAVED TO VAULT" | |
| 5.8 | Summary text is complete (scroll to verify it doesn't cut off) | |
| 5.9 | Check vault: file exists at `99 - System/ai-memory/YYYY-Www.md` | |

---

## 6. AI Chat — mentor mode

| # | Check | Result |
|---|-------|--------|
| 6.1 | Navigate to **AI Chat** → input enabled, quick action cards shown | |
| 6.2 | Type a message, press **Enter** → message sent, loading dots appear, AI responds | |
| 6.3 | Click **"Plan my week"** quick action → AI responds with a structured plan using real vault data | |
| 6.4 | AI response does NOT invent fictional project names or people | |
| 6.5 | Ask "What are my active projects?" → AI lists only projects that exist in the vault | |
| 6.6 | "Save to vault" link appears under AI response; click it → confirmation shown | |
| 6.7 | Verify saved file exists at `99 - System/ai-chat/ai-response-YYYY-MM-DD-*.md` | |
| 6.8 | Click **"+ New conversation"** → chat clears | |

---

## 7. Settings — API key persistence

| # | Check | Result |
|---|-------|--------|
| 7.1 | Reload the app (Ctrl+R in dev) → API key field pre-filled from storage | |
| 7.2 | Change provider (e.g. Anthropic), save a key, switch back to Gemini → Gemini key still works | |
| 7.3 | AI Chat still responds after reload (key persisted across sessions) | |

---

## Bug log

> Add any failures found during testing. Format: `[check #] Description of what went wrong.`

```
(empty)
```
