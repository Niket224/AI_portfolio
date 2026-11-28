export type ChatRole = 'user' | 'assistant'
export type ConversationRole = ChatRole
export type MessageStatus = 'complete' | 'streaming' | 'stopped' | 'error'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: number
  status: MessageStatus
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
}

export interface ConversationStoreV1 {
  version: 1
  activeConversationId: string | null
  conversations: Conversation[]
}

export interface ChatContextMessage {
  role: ChatRole
  content: string
}

export interface ChatRequest {
  question: string
}

export interface ChatResponse {
  answer: string | null
}

export interface SuggestedQuestionGroup {
  title: string
  questions: readonly string[]
}
