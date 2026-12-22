# DocVault

Offline-first reusable document & template vault built with **Vite + TypeScript** and **FastAPI + SQLite FTS5**.

Instead of scattering Word files across folders, DocVault organizes documents into customizable **Spaces** (e.g., *Logistics & Claims*, *Sales Proposals*, *HR & Offers*), lets you search instantly with FTS5 and normalized code matching, turns any past document into an interactive template with a Telegram-style replacement navigator, and exports to `.docx` in one click.

## Highlights

- **Customizable Spaces (`F1`)** — define your own fields and status labels per workflow, or start from 3 built-in presets.
- **Unified Desktop + Browser Demo (`F2`)** — one TypeScript codebase with a `StorageAdapter` (FastAPI + SQLite locally, IndexedDB in browser demo).
- **SQLite FTS5 + Normalized Code Search (`F3`)** — instant BM25 full-text search plus format-agnostic ID matching (`5104218` matches `10131010/141026/5104218`).
- **Saved Views & Command Palette (`F4`, `F13`)** — pin filter combinations to the sidebar and jump anywhere with `Cmd+K` / `Ctrl+K`.
- **Template Builder 2.0 (`F6`)** — auto-detects schema fields and `{placeholders}`, with `↑`/`↓` occurrence navigation, full changes list, Continuous/Pages view, and floating selection copy.
- **High-Contrast Themes & Bilingual UI** — 6 light/dark color palettes (including Warm Cream) and instant `RU / EN` toggle.

## Quick start (local)

```bash
# 1. Build frontend
cd frontend && npm install && npm run build && cd ..

# 2. Run backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn backend.app:app --reload
```

Open <http://127.0.0.1:8000>, or run `.venv/bin/python -m backend.desktop` for a native desktop window.

## Running tests

```bash
.venv/bin/pytest
```
