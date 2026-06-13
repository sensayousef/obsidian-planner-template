# Sprint 10 — Hermes AI Agent

**Status:** Research required — do NOT start implementation until research phase is complete  
**Goal:** Integrate Hermes as an AI chat agent inside the app's AI Chat feature, giving users access to a capable open-source model without requiring their own API key.

---

## What is Hermes?

> **Research incomplete.** The details below are preliminary. Full research is required before scoping implementation.

Hermes (likely referring to NousResearch's Hermes series — e.g. Hermes 3, Hermes 2 Pro) is an open-source fine-tuned LLM built on top of Llama or Mistral base models. It is known for strong instruction-following, function/tool-call capability, and chat quality. It can be run:

- Locally via `llama.cpp`, `Ollama`, or `LM Studio`
- Via hosted inference APIs (e.g. Groq, Together AI, Fireworks AI, OpenRouter)

---

## Why add Hermes?

- Gives users a powerful AI chat option that does not require an Anthropic/OpenAI/Gemini API key
- Hermes has strong tool-call support, which aligns with our existing `add_task` / tool-use architecture
- Open-source models are attractive for privacy-conscious users (local run) or cost-conscious users (cheap hosted inference)
- Rounds out the provider offering: Claude (premium) · GPT-4 (mainstream) · Gemini (Google) · Hermes (open-source)

---

## Research phase — REQUIRED before implementation

> These questions must be answered before any Sprint 10 implementation begins.
> Assign this research as its own task and record findings below.

### Questions to answer

| # | Question |
|---|----------|
| R1 | Which Hermes version/variant should we target? (Hermes 3 70B? Hermes 2 Pro 8B?) |
| R2 | What is the best delivery mechanism? Local (Ollama) vs hosted (Groq / OpenRouter / Together)? |
| R3 | What is the API interface? Does it expose an OpenAI-compatible `/v1/chat/completions` endpoint? |
| R4 | Does Hermes support streaming responses? (We currently stream Claude via SSE; need parity.) |
| R5 | Does Hermes support tool/function call format compatible with our `toolSchemas.ts`? |
| R6 | What are the model's real context window limits? (Affects vault context injection.) |
| R7 | If local: what are the hardware requirements? Is this realistic for our desktop app users? |
| R8 | If hosted: which providers offer Hermes? What are the rate limits / pricing? |
| R9 | License: is Hermes commercially usable? What attribution, if any, is required? |
| R10 | Are there existing OpenAI-compatible SDK wrappers we can reuse vs writing a new provider? |

### Research findings
> Fill this section in when research is complete. Then update the implementation scope below.

- **Target model:** TBD
- **Delivery:** TBD (local / hosted)
- **API compatibility:** TBD
- **Streaming:** TBD
- **Tool calls:** TBD
- **Context window:** TBD
- **Hardware / pricing:** TBD
- **License:** TBD

---

## Provisional implementation scope
> Subject to change based on research findings.

### Phase 1 — Provider plumbing

| # | Task | Notes |
|---|------|-------|
| 1 | Add `hermes` as a new AI provider type in `shared/ai/chatTypes.ts` | Mirrors the `claude` / `openai` / `gemini` entries |
| 2 | Create `shared/ai/hermesProvider.ts` | Handles API call, response parsing, streaming; keeps all Hermes-specific logic in one file |
| 3 | Extend `shared/services/aiService.ts` (or equivalent router) to dispatch to `hermesProvider` | No changes to calling code — just a new branch in the provider switch |
| 4 | Add Hermes to `AIProviderSection` and `AIProviderCard` in Settings | User enters API key (or Ollama base URL) — same UX as existing providers |
| 5 | Persist Hermes config in `AppSettings` store | `apiKeys.hermes` field + optional `hermesBaseUrl` for local Ollama |

### Phase 2 — Chat integration

| # | Task | Notes |
|---|------|-------|
| 6 | Wire Hermes as a selectable model in `AiChatPage` | Appears in model selector alongside Claude, GPT-4, Gemini |
| 7 | Confirm streaming works end-to-end in `ChatArea` | If Hermes streams via SSE, no new UI needed; if polling, add polling path |
| 8 | Test tool calls with Hermes | Run `add_task` through Hermes; verify tool-call round-trip works; degrade gracefully if not |

### Phase 3 — Hermes persona (optional / stretch)

| # | Task | Notes |
|---|------|-------|
| 9 | Hermes-specific system prompt | Tune the planning-mentor system prompt for Hermes's instruction style |
| 10 | Hermes UI badge / label in chat | Small visual distinction so users know which model responded |

---

## Out of scope for this sprint

- Training, fine-tuning, or hosting our own model
- Replacing Claude as the default model (Hermes is an addition, not a replacement)
- Mobile / on-device inference (separate research spike needed)
- Adding more open-source models beyond Hermes (one model at a time)

---

## Definition of done

- [ ] Research phase complete — all R1–R10 answered and recorded above
- [ ] Hermes appears as a selectable provider in Settings (API key or base URL)
- [ ] User can start a chat session using Hermes in `AiChatPage`
- [ ] Streaming responses render correctly in `ChatArea`
- [ ] `add_task` tool call works (or is gracefully degraded with a visible message)
- [ ] No regressions in Claude / OpenAI / Gemini paths
- [ ] No hardcoded API keys or base URLs

---

## Open questions (resolve in research phase)

1. Should Hermes be the default model for new users who haven't set up an API key? (Could lower the barrier to entry.)
2. If we support Ollama, should we auto-detect a running local instance, or always require manual URL entry?
3. Should we surface a "recommended" Hermes variant in the UI, or let users paste any Hermes model ID?
