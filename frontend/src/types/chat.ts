export type ChatRole = 'user' | 'assistant'
export type ConversationRole = ChatRole
export type MessageStatus = 'complete' | 'streaming' | 'stopped' | 'error'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: number
  status: MessageStatus
  retryable?: boolean
}

export type ConversationMessage = ChatMessage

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

export interface ChatRequest {
  question: string
}

export interface ChatStreamRequest {
  conversation_id: string
  message_id: string
  question: string
}

export interface ChatStreamStartedEvent {
  type: 'started'
  conversationId: string
  messageId: string
}

export interface ChatStreamDeltaEvent {
  type: 'delta'
  conversationId: string
  messageId: string
  text: string
}

export interface ChatStreamCompletedEvent {
  type: 'completed'
  conversationId: string
  messageId: string
  finishReason: string | null
}

export interface ChatStreamErrorEvent {
  type: 'error'
  code: string
  message: string
  retryable: boolean
}

export type ChatStreamEvent =
  | ChatStreamStartedEvent
  | ChatStreamDeltaEvent
  | ChatStreamCompletedEvent
  | ChatStreamErrorEvent

export interface ChatResponse {
  answer: string | null
}

export interface SuggestedQuestionGroup {
  title: string
  questions: readonly string[]
}
