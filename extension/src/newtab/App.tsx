import { useEffect, useRef, useState } from 'react'
import type { TabInfo } from '../shared/types'

type TabState = TabInfo & { loading: boolean; error?: string; windowId?: number }

export default function App() {
  const [tabs, setTabs] = useState<TabState[]>([])
  const [groups, setGroups] = useState<Record<string, string[]>>({})
  const [classifying, setClassifying] = useState(false)
  const classifyStarted = useRef(false)

  useEffect(() => {
    loadTabs()
  }, [])

  useEffect(() => {
    if (tabs.length > 0 && tabs.every((t) => !t.loading) && !classifyStarted.current) {
      classifyStarted.current = true
      const summarized = tabs.filter((t) => !t.error && t.summary)
      if (summarized.length > 0) classifyTabs(summarized)
    }
  }, [tabs])

  async function extractContent(tabId: number): Promise<string> {
    // Try content script first (fast path), fall back to scripting API
    try {
      const pageContent = await chrome.tabs.sendMessage(tabId, { type: 'EXTRACT_CONTENT' })
      return pageContent?.content ?? ''
    } catch {
      const results = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          const clone = document.body.cloneNode(true) as HTMLElement
          clone.querySelectorAll('script, style, noscript').forEach((el) => el.remove())
          return clone.innerText.replace(/\s+/g, ' ').trim().slice(0, 10000)
        },
      })
      return results[0]?.result ?? ''
    }
  }

  async function loadTabs() {
    const chromeTabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })
    const initial: TabState[] = chromeTabs
      .filter((t) => t.id && t.url && t.title)
      .map((t) => ({
        id: t.id!,
        url: t.url!,
        title: t.title!,
        favIconUrl: t.favIconUrl,
        loading: true,
        windowId: t.windowId,
      }))
    setTabs(initial)

    await Promise.all(
      initial.map(async (tab) => {
        try {
          const content = await extractContent(tab.id)
          const result = await chrome.runtime.sendMessage({
            type: 'SUMMARIZE_TABS',
            payload: { url: tab.url, title: tab.title, content },
          })
          if (result?.__error) throw new Error(result.__error)
          setTabs((prev) =>
            prev.map((t) =>
              t.id === tab.id
                ? { ...t, summary: result.summary, contentType: result.content_type, loading: false }
                : t,
            ),
          )
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Could not summarize'
          setTabs((prev) =>
            prev.map((t) =>
              t.id === tab.id ? { ...t, loading: false, error: msg } : t,
            ),
          )
        }
      }),
    )
  }

  async function classifyTabs(summarized: TabState[]) {
    setClassifying(true)
    try {
      const result = await chrome.runtime.sendMessage({
        type: 'CLASSIFY_TABS',
        payload: {
          tabs: summarized.map((t) => ({
            url: t.url,
            title: t.title,
            summary: t.summary ?? '',
            content_type: t.contentType ?? null,
          })),
        },
      })
      setGroups(result.groups ?? {})
    } catch {
      // fall back to ungrouped display
    } finally {
      setClassifying(false)
    }
  }

  function switchToTab(tab: TabState) {
    chrome.tabs.update(tab.id, { active: true })
    if (tab.windowId != null) chrome.windows.update(tab.windowId, { focused: true })
  }

  const groupEntries = Object.entries(groups)
  const groupedUrls = new Set(groupEntries.flatMap(([, urls]) => urls))
  const ungrouped = tabs.filter((t) => !groupedUrls.has(t.url))
  const tabByUrl = Object.fromEntries(tabs.map((t) => [t.url, t]))

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-purple-400">TabMind</h1>
        <p className="text-gray-400 mt-1">Your AI-powered tab dashboard</p>
      </header>

      {tabs.length === 0 ? (
        <p className="text-gray-500">No tabs found.</p>
      ) : groupEntries.length > 0 ? (
        <div className="space-y-8">
          {groupEntries.map(([groupName, urls]) => (
            <section key={groupName}>
              <h2 className="text-lg font-semibold text-purple-300 mb-3 capitalize">{groupName}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {urls.map((url) =>
                  tabByUrl[url] ? (
                    <TabCard key={url} tab={tabByUrl[url]} onSwitch={switchToTab} />
                  ) : null,
                )}
              </div>
            </section>
          ))}
          {ungrouped.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-purple-300 mb-3">Other</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ungrouped.map((tab) => (
                  <TabCard key={tab.id} tab={tab} onSwitch={switchToTab} />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div>
          {classifying && (
            <p className="text-sm text-gray-500 mb-4 animate-pulse">Classifying tabs…</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tabs.map((tab) => (
              <TabCard key={tab.id} tab={tab} onSwitch={switchToTab} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TabCard({ tab, onSwitch }: { tab: TabState; onSwitch: (tab: TabState) => void }) {
  return (
    <div
      role="button"
      className="rounded-xl border border-gray-800 bg-gray-900 p-4 flex flex-col gap-2 cursor-pointer hover:border-purple-700 transition-colors"
      onClick={() => onSwitch(tab)}
    >
      <div className="flex items-center gap-2 min-w-0">
        {tab.favIconUrl && (
          <img
            src={tab.favIconUrl}
            alt=""
            className="w-4 h-4 shrink-0"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        )}
        <span className="font-medium text-sm truncate">{tab.title}</span>
        {tab.contentType && (
          <span className="ml-auto shrink-0 text-xs px-2 py-0.5 rounded-full bg-purple-900 text-purple-300">
            {tab.contentType}
          </span>
        )}
      </div>

      {tab.loading ? (
        <div className="space-y-1.5">
          <div className="h-3 w-full rounded bg-gray-800 animate-pulse" />
          <div className="h-3 w-5/6 rounded bg-gray-800 animate-pulse" />
          <div className="h-3 w-4/6 rounded bg-gray-800 animate-pulse" />
        </div>
      ) : tab.error ? (
        <p className="text-xs text-gray-500 italic">{tab.error}</p>
      ) : (
        <p className="text-sm text-gray-300 line-clamp-3">{tab.summary}</p>
      )}

      <p className="text-xs text-gray-600 truncate mt-auto">{tab.url}</p>
    </div>
  )
}
