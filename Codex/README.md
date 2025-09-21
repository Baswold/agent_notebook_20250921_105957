# Agentic Notebook (Vanilla, Local‑first)

A lightweight, single‑page “agentic notebook” that runs locally in your browser. It stores notes in `localStorage`, provides AI assistance (OpenAI or Claude) when needed, and stays fully functional offline with graceful fallbacks.

- Open `index.html` directly or serve the folder with any static server
- Keep everything on your machine — local Git repo only (no GitHub required)
- Optional API keys are encrypted locally with your passphrase

## Features

- Note editor with auto‑save and title placeholder (no fake “Untitled” stored)
- Slash commands: `/research`, `/plan`, `/expand`, `/clarify`, `/cleanup`, `/diagram`, `/mockup`
- AI Companion panel with suggestions, citations, accept/dismiss
- Autonomous mode that waits for idle time, requires strong triggers, and avoids duplicates
- Timeline/History and optional Chat view
- Markdown preview + one‑click formatting
- Font family and size pickers that persist
- Settings with encrypted API key storage (AES‑GCM via Web Crypto)
- Keyboard: `Cmd/Ctrl+S` save, `Cmd/Ctrl+K` autonomous, `Cmd/Ctrl+,` settings

## Quickstart

1) Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 5173
# open http://localhost:5173
```

2) Open Settings (gear) → set a passphrase and (optionally) paste an OpenAI or Claude key. Save.

3) Start typing. Use `/` for commands. Toggle Markdown, fonts, sizes from the header.

If you see CORS errors, run from a local server instead of `file://`.

## Data & Security

- Notes live in `localStorage` under key `agentic-notebook:v1`.
- API keys are encrypted with AES‑GCM using a PBKDF2 key from your passphrase.
- Decrypted keys only live in memory for the current session.

## Local Git (no GitHub)

This folder is already initialized with Git.

```bash
git status
git add -A
git commit -m "docs: initial README and docs skeleton"
```

No remote is required; your work stays on disk.

## Docs

See `docs/` for deeper usage, architecture, and a living changelog.
