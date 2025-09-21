# Usage Guide

## Opening the app

- Double‑click `index.html`, or
- Serve the folder locally and open the URL:

```bash
python3 -m http.server 5173
```

## Settings (gear icon)

- Add passphrase and API keys (OpenAI or Claude)
- Model and Max tokens per response
- Autonomous delay (ms)
- Theme (light/dark)
- Font family, font size, Markdown preview

## Writing

- Type to create content. Title placeholder appears until you set a title.
- Use `/` to open the helper and run commands:
  - `/research` `/plan` `/expand` `/clarify` `/cleanup` `/diagram` `/mockup`
- Accept or dismiss suggestions in the AI panel.
- “Flatten” AI blocks to merge them into plain text.

## Markdown

- Toggle “MD” to preview as Markdown (read‑only)
- Click “Fmt” to convert current note to HTML from Markdown

## Autonomous help (guarded)

- Runs only when:
  - You’ve been idle ≥ max(8s, your delay)
  - Content is substantial and contains strong triggers (e.g., a question)
  - No duplicate snapshot was processed recently
  - ≤ 2–3 pending suggestions

## Data & Security

- Notes live in `localStorage` under `agentic-notebook:v1`
- API keys are encrypted locally with AES‑GCM
- No remote service is required

---

See `docs/architecture.md` for technical details.
