export interface TabInfo {
  id: number
  url: string
  title: string
  favIconUrl?: string
  summary?: string
  contentType?: string
}

export interface PageContent {
  url: string
  title: string
  content: string
}

export type MessageType =
  | 'EXTRACT_CONTENT'
  | 'SUMMARIZE_TABS'
  | 'CLASSIFY_TABS'
  | 'CHAT'

export interface ExtensionMessage {
  type: MessageType
  payload?: unknown
}
