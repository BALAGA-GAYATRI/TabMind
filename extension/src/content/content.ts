import type { ExtensionMessage, PageContent } from '../shared/types'

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, _sender, sendResponse) => {
    if (message.type === 'EXTRACT_CONTENT') {
      sendResponse(extractContent())
    }
  },
)

function extractContent(): PageContent {
  // Remove script/style nodes, get visible text
  const clone = document.body.cloneNode(true) as HTMLElement
  clone.querySelectorAll('script, style, noscript').forEach((el) => el.remove())

  return {
    url: location.href,
    title: document.title,
    content: (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').trim(),
  }
}
