# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

TabMind is a Chrome browser extension (Manifest V3) with a FastAPI Python backend powered by Azure OpenAI. Core features: new-tab dashboard showing all open tabs as summarized cards, sidebar chat with any page, and semantic tab classification.

## Commands

### Extension (`/extension`)

```bash
npm install          # install dependencies
npm run dev          # Vite dev server for UI iteration
npm run build        # tsc check + Vite build → dist/
```

After building, load `extension/dist/` in Chrome via `chrome://extensions` → Developer mode → Load unpacked.

### Backend (`/backend`)

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env        # add Azure OpenAI credentials
uvicorn main:app --reload      # dev server on :8000, docs at /docs
```

## Architecture

### Extension entry points (Vite multi-page build)

| Entry | Source | Purpose |
|---|---|---|
| `newtab.html` | `src/newtab/` | Dashboard — new tab override |
| `sidebar.html` | `src/sidebar/` | Side Panel chat UI |
| `service-worker.js` | `src/background/service-worker.ts` | MV3 background script, routes messages to backend |
| `content.js` | `src/content/content.ts` | Injected into pages, extracts DOM text |

- `public/manifest.json` is copied as-is to `dist/` by Vite
- `src/shared/types.ts` — shared TypeScript types (TabInfo, PageContent, ExtensionMessage)
- CSS entry: `src/index.css` (Tailwind directives), imported by both React entry points

### Message flow

Content script extracts page text → `chrome.runtime.sendMessage` → background service worker → POST to FastAPI backend → response back to content script or sidebar via `chrome.runtime.sendMessage`.

### Backend structure

- `main.py` — FastAPI app, CORS for `chrome-extension://`, mounts routers
- `services/azure_openai.py` — `AzureOpenAIService` wraps `AsyncAzureOpenAI`
- `models/schemas.py` — Pydantic v2 request/response models
- `agents/` — one agent class per capability: Extractor, Classifier, Summarizer, QA, Connector, Narrator

### Environment variables

Copy `.env.example` to `backend/.env`. Required: `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT_GPT4O_MINI`, `AZURE_OPENAI_DEPLOYMENT_GPT4O`, `AZURE_OPENAI_DEPLOYMENT_EMBEDDINGS`.
