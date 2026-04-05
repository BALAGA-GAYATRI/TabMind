# TabMind

> AI-powered tab management for Chrome — summaries, semantic grouping, and chat with any page.

Most people accumulate dozens of tabs with no memory of why they opened them. TabMind fixes that by replacing your new tab page with a dashboard that reads every open tab, summarizes it in one sentence, and groups related tabs together. A sidebar lets you chat with the content of any page without copy-pasting anything.

---

## What it looks like

**New tab dashboard**
Every time you open a new tab, TabMind scans all your open tabs, generates a one-sentence summary for each, and organizes them into groups (Articles, Documentation, Tools, Shopping, etc.). **Click any card to jump straight to that tab**.

**Sidebar chat**
Click the TabMind button in the Chrome toolbar to open a chat panel on the right side of any page. Ask questions about what you're reading — TabMind reads the page content and answers based on it, without you needing to copy anything.

---

## How it works

TabMind has two parts that work together:

```
Chrome Extension  →  FastAPI Backend  →  Azure OpenAI (GPT-4o mini)
```

- The **Chrome extension** reads your open tabs and the content of pages you're viewing.
- The **FastAPI backend** runs locally on your machine and handles all AI calls.
- **Azure OpenAI** powers the summarization, grouping, and chat.

The backend must be running for the extension to work. It only accepts requests from the extension (not from arbitrary browser tabs), and all your data stays on your machine — nothing is stored or logged.

---

## Prerequisites

Before you start, you need:

- **Python 3.10+**
- **Node.js 18+** and npm
- **Google Chrome** (version 114 or later)
- An **Azure OpenAI** resource with the following deployments:
  - A `gpt-4o-mini` deployment (used for summarization, classification, and chat)
  - A `gpt-4o` deployment (wired in, reserved for future features)
  - A `text-embedding-3-small` deployment (reserved for future features)

If you don't have an Azure OpenAI resource, you can create one in the [Azure Portal](https://portal.azure.com). Once created, go to **Azure AI Foundry → Deployments** to create the model deployments, and to **Keys and Endpoint** to get your endpoint URL and API key.

---

## Local setup

### 1. Clone the repository

```bash
git clone <repo-url>
cd TabMind
```

### 2. Set up the backend

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configure your Azure OpenAI credentials

Copy the example environment file and fill in your values:

```bash
cp ../.env.example .env
```

Open `backend/.env` and set the following:

```env
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_API_KEY=your-api-key-here
AZURE_OPENAI_DEPLOYMENT_GPT4O_MINI=your-gpt4o-mini-deployment-name
AZURE_OPENAI_DEPLOYMENT_GPT4O=your-gpt4o-deployment-name
AZURE_OPENAI_DEPLOYMENT_EMBEDDINGS=your-embeddings-deployment-name
```

All five variables are required at startup. Find the endpoint and key in Azure Portal under your OpenAI resource → **Keys and Endpoint**. Find the deployment names in **Azure AI Foundry → Deployments**.

### 4. Start the backend

```bash
# From inside the backend/ folder, with the virtual environment active:
uvicorn main:app --reload
```

The backend is now running at `http://localhost:8000`. You can verify it's working by visiting `http://localhost:8000/health` — you should see `{"status": "ok"}`.

Leave this terminal running. The extension will not work without it.

### 5. Build the extension

Open a second terminal:

```bash
cd extension
npm install
npm run build
```

This creates a `extension/dist/` folder with the built extension files.

### 6. Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** using the toggle in the top-right corner
3. Click **Load unpacked**
4. Select the `extension/dist/` folder

TabMind is now installed. You'll see its icon appear in the Chrome toolbar.

---

## Using TabMind

### Dashboard (new tab page)

Open a new tab. TabMind will:
1. Find all your open tabs
2. Show each as a card with a loading animation while it's being summarized
3. Display a one-sentence summary and a content type badge (Article, Documentation, Tool, etc.) on each card
4. Group the cards by content type once all summaries are ready

Click any card to switch to that tab.

### Sidebar chat

1. Navigate to any webpage you want to ask questions about
2. Click the **TabMind icon** in the Chrome toolbar — a chat panel opens on the right
3. Type a question about the page and press Enter
4. TabMind reads the page content and answers based on it

The chat supports follow-up questions and maintains conversation history within the session.

---

## Rebuilding after changes

If you make changes to the extension source code, rebuild and reload:

```bash
# In the extension/ folder:
npm run build
```

Then go to `chrome://extensions`, find TabMind, and click the **reload icon** (circular arrow). Also refresh any tab you want the updated content script to apply to.

---

## Project structure

```
TabMind/
├── backend/                  # FastAPI Python backend
│   ├── main.py               # App entry point, routes
│   ├── requirements.txt      # Python dependencies
│   ├── agents/               # One agent class per AI capability
│   │   ├── summarizer.py     # Summarizes a single page
│   │   ├── classifier.py     # Groups tabs by semantic type
│   │   └── qa.py             # Multi-turn chat grounded in page content
│   ├── services/
│   │   └── azure_openai.py   # Async wrapper around Azure OpenAI SDK
│   └── models/
│       └── schemas.py        # Pydantic request/response models
│
└── extension/                # Chrome MV3 extension (React + TypeScript + Vite)
    ├── src/
    │   ├── newtab/           # New tab dashboard UI
    │   ├── sidebar/          # Sidebar chat UI
    │   ├── background/       # Service worker — routes messages to backend
    │   ├── content/          # Content script — extracts page text
    │   └── shared/           # Shared TypeScript types
    ├── public/
    │   └── manifest.json     # Chrome extension manifest
    └── dist/                 # Built output — load this in Chrome
```

---

## Troubleshooting

**New tab shows no cards / cards stay on loading**
- Make sure the backend is running (`uvicorn main:app --reload` in the `backend/` folder)
- Check that your `.env` credentials are correct by visiting `http://localhost:8000/health`
- Open Chrome DevTools on the new tab page (right-click → Inspect) and check the Console for errors

**Sidebar says "Something went wrong. Is the backend running?"**
- The backend is not running or crashed — check the terminal where you started `uvicorn`

**Chat doesn't know about the page content / shows "Ask anything about this page" instead of the page title**
- Refresh the page you're chatting about, then reopen the sidebar. The content script only runs on page load.
- The sidebar cannot read Chrome internal pages (`chrome://...`) or the Chrome Web Store.

**After rebuilding, changes don't appear**
- Go to `chrome://extensions` and click the reload icon on the TabMind card
- Refresh the tab you're testing on

---

## Tech stack

| Layer | Technology |
|---|---|
| Extension UI | React 18, TypeScript, Tailwind CSS |
| Extension build | Vite 5 (multi-page) |
| Backend | FastAPI, Python, Pydantic v2 |
| AI | Azure OpenAI via `openai` Python SDK (AsyncAzureOpenAI) |
| Models | GPT-4o mini (summarization, classification, chat) |
