# Architecture Overview

This project is a single‑page, local‑first web app built with vanilla HTML/CSS/JS.

- `index.html` – static layout, header controls, settings modal
- `styles.css` – theme variables, layout, editor, Markdown styles
- `app.js` – state model, rendering, editor logic, AI pipeline, settings

## State Model

- Persisted in `localStorage` under key `agentic-notebook:v1`:
  - `notes[]`: `{ id, title, content, aiSuggestions[], tasks[], threads[] }`
  - `settings`: theme, model, autonomous delay, font/size, markdown preview, encrypted keys
- Volatile runtime (`state.volatile`): decrypted keys, inflight flags, queues, timers

## AI Pipeline

- `callOpenAI(...)` – chat completions with strict JSON output parsing
- `localSuggest(...)` – offline fallback suggestions
- `runAiTask(type, ...)` – produce a suggestion; co‑author mode inserts inline
- Timeline/History/Lifelines are rendered from `aiSuggestions`

## Autonomous Mode (guarded)

- Only runs if: user idle ≥ max(8s, delay), strong triggers present, content length ≥ 120
- Global 8s rate limit, skip if >2–3 pending suggestions
- Stores a `contentFingerprint(note)` to avoid duplicative runs

## Security

- API keys are encrypted with AES‑GCM using a key derived from a passphrase (PBKDF2)
- Decryption happens only on demand; plaintext lives only in memory

## Editor

- Contenteditable area for rich text
- Markdown preview mode renders via `marked` (read‑only)
- Font family/size control update CSS custom properties

## Panels

- Notes sidebar (collapsible)
- AI companion panel (toggleable)
- Tabs: timeline, lifelines, history

---

See `docs/usage.md` for hands‑on workflows.
