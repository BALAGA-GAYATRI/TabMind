import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

function renderMarkdown(text: string): ReactNode {
  return text.split('\n').map((line, i) => {
    const boldLine = (str: string) =>
      str.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
        part.startsWith('**') && part.endsWith('**')
          ? <strong key={j}>{part.slice(2, -2)}</strong>
          : part
      )

    if (line.match(/^[-*] /)) {
      return <li key={i} className="ml-4 list-disc">{boldLine(line.slice(2))}</li>
    }
    if (line.trim() === '') return <br key={i} />
    return <p key={i} className="mb-1">{boldLine(line)}</p>
  })
}
import type { PageContent } from '../shared/types'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [pageContent, setPageContent] = useState<PageContent | null>(null)
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tab = tabs[0]
      if (!tab?.id) return
      try {
        const content = await chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_CONTENT' })
        setPageContent(content)
      } catch {
        // content script not available on this page
      }
    })
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSubmit() {
    if (!input.trim() || loading) return
    const userMessage = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }])
    setLoading(true)

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'CHAT',
        payload: {
          url: pageContent?.url ?? '',
          content: pageContent?.content ?? '',
          message: userMessage,
          history: messages,
        },
      })
      setMessages((prev) => [...prev, { role: 'assistant', content: response.reply }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong. Is the backend running?' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      <div className="p-4 border-b border-gray-800">
        <h2 className="font-semibold text-purple-400">TabMind Chat</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {pageContent ? `Chatting about: ${pageContent.title}` : 'Ask anything about this page'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-gray-600 text-center mt-8">
            Ask a question about the current page.
          </p>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                msg.role === 'user'
                  ? 'bg-purple-700 text-white'
                  : 'bg-gray-800 text-gray-200'
              }`}
            >
              {msg.role === 'assistant'
                ? <ul className="space-y-0.5">{renderMarkdown(msg.content)}</ul>
                : msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-800 rounded-xl px-3 py-2">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:300ms]" />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 border-t border-gray-800">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Ask about this page…"
          disabled={loading}
          className="w-full rounded-lg bg-gray-800 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500 disabled:opacity-50"
        />
      </div>
    </div>
  )
}
