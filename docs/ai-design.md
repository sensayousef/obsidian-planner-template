# AI Design

> See `architecture.md` for stack overview. This doc covers the AI provider abstraction, journal memory system, and tool definitions in detail.

## Provider Abstraction

All three providers implement the same TypeScript interface:

```ts
interface AIMessage {
  role: 'user' | 'assistant' | 'tool_result'
  content: string | ToolResultContent[]
}

interface AIClient {
  chat(params: {
    messages: AIMessage[]
    system: string
    tools?: ToolDefinition[]
    onChunk?: (chunk: string) => void  // streaming
  }): Promise<AIResponse>
}
```

Implementations live in `app/src/shared/ai/providers/`:
- `anthropic.ts` — uses `@anthropic-ai/sdk`, enables prompt caching on system + journal blocks
- `openai.ts` — uses `openai` SDK, maps tool format to OpenAI function-calling schema
- `gemini.ts` — uses `@google/generative-ai`, maps to Gemini function-calling schema

`client.ts` reads the active provider from Zustand settings store and delegates to the right implementation.

## System Prompt Builder

`prompts.ts` builds the system prompt dynamically on each conversation turn:

1. **Static identity block** (cached): product purpose, user's name, timezone, key preferences from onboarding
2. **Journal insights block** (cached, updated weekly): structured bullets from `journal_insights` table — mood trends, recurring themes, open loops, long-term goals
3. **Recent journal block** (cached with 5-min TTL): last 7 days of non-private journal entry summaries
4. **Context chips block** (dynamic): whichever context chips the user pinned in chat — today's schedule, a specific project, workout history, etc.

Prompt caching is applied on Anthropic; equivalent structured ordering is used on OpenAI/Gemini.

## Tool Definitions

All tools are defined once in `tools.ts` and adapted per-provider in each implementation.

| Tool | Description |
|------|-------------|
| `read_vault_file(path)` | Read any markdown file from the vault |
| `write_vault_file(path, content)` | Write/overwrite a markdown file; also upserts SQLite |
| `list_today_tasks()` | Return today's task list from SQLite |
| `create_daily_plan(date, preferences)` | Generate hour-by-hour plan and write to daily note |
| `process_inbox()` | Read `00 - Raw/` items and file them; return summary |
| `start_weekly_review()` | Begin weekly review flow; pull week's data + journal |
| `read_journal(date_range)` | Read journal entries for a date range |
| `append_journal(date, entry_text, mood?, energy?, tags?)` | Append to today's journal file |
| `search_vault(query)` | Full-text search across vault files |
| `list_projects()` | Return active projects with status and next actions |
| `list_courses()` | Return current courses with upcoming assignments/exams |

## Journal Memory System

### Entry format (markdown frontmatter)
```markdown
---
date: 2026-05-07
mood: 4
energy: 3
tags: [work, health]
private: false
---

Entry body text here.
```

### Insight generation (weekly job)
Every Sunday after midnight (or on demand via Settings):
1. Read all non-private entries from the past week
2. Send to AI with a structured prompt requesting:
   - Mood trend (1–5 average + direction)
   - Top 3 recurring themes
   - Open loops / unresolved tensions
   - Goals mentioned
   - One-line character insight
3. Store output in `journal_insights` table as JSON
4. These insights become the **journal insights block** in every future system prompt

### Privacy controls
- `private: true` in frontmatter → entry excluded from AI context entirely
- Settings toggle: `Journal as AI memory: ON / SHARED-ONLY / OFF`
  - `OFF` → no journal data ever sent to AI
  - `SHARED-ONLY` → only `private: false` entries used (default)
  - `ON` → all entries including private ones used (user opt-in)
- "Forget this entry" action removes it from `journal_insights` on next rebuild
