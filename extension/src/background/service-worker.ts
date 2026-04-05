import type { ExtensionMessage } from '../shared/types'

const API_BASE = 'http://localhost:8000'

// Open sidebar when the action button is clicked
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(console.error)

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, _sender, sendResponse) => {
    handleMessage(message)
      .then(sendResponse)
      .catch((err) => {
        console.error(err)
        sendResponse({ __error: String(err) })
      })
    return true // keep channel open for async response
  },
)

async function handleMessage(message: ExtensionMessage): Promise<unknown> {
  switch (message.type) {
    case 'SUMMARIZE_TABS':
      return fetch(`${API_BASE}/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message.payload),
      }).then((r) => r.json())

    case 'CLASSIFY_TABS':
      return fetch(`${API_BASE}/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message.payload),
      }).then((r) => r.json())

    case 'CHAT':
      return fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message.payload),
      }).then((r) => r.json())

    default:
      return null
  }
}
