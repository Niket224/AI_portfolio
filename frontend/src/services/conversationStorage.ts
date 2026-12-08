import type {
  ChatMessage,
  Conversation,
  ConversationStoreV1,
  MessageStatus,
} from '../types/chat'

export const CONVERSATION_STORAGE_KEY = 'niket-ai-conversations-v1'
export const MAX_CONVERSATIONS = 30
export const MAX_MESSAGES_PER_CONVERSATION = 50
const MAX_MESSAGE_LENGTH = 12000
const MAX_TITLE_LENGTH = 55

const roles = new Set(['user', 'assistant'])
const statuses = new Set<MessageStatus>(['complete', 'streaming', 'stopped', 'error'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 8.64e15
}

function normalizeMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)) return null
  if (
    typeof value.id !== 'string' ||
    !value.id.trim() ||
    !roles.has(String(value.role)) ||
    typeof value.content !== 'string' ||
    !isTimestamp(value.createdAt) ||
    !statuses.has(value.status as MessageStatus)
  ) return null

  const interrupted = value.status === 'streaming'
  return {
    id: value.id.slice(0, 100),
    role: value.role as ChatMessage['role'],
    content: value.content.slice(0, MAX_MESSAGE_LENGTH),
    createdAt: value.createdAt,
    status: interrupted ? 'stopped' : value.status as MessageStatus,
    ...(interrupted
      ? { retryable: true }
      : typeof value.retryable === 'boolean'
        ? { retryable: value.retryable }
        : {}),
  }
}

function normalizeConversation(value: unknown): Conversation | null {
  if (!isRecord(value) || !Array.isArray(value.messages)) return null
  if (
    typeof value.id !== 'string' ||
    !value.id.trim() ||
    typeof value.title !== 'string' ||
    !isTimestamp(value.createdAt) ||
    !isTimestamp(value.updatedAt)
  ) return null

  const messages = value.messages
    .map(normalizeMessage)
    .filter((message): message is ChatMessage => message !== null)
    .slice(-MAX_MESSAGES_PER_CONVERSATION)

  return {
    id: value.id.slice(0, 100),
    title: value.title.trim().slice(0, MAX_TITLE_LENGTH) || 'New Chat',
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    messages,
  }
}

function normalizeStore(value: unknown): ConversationStoreV1 | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.conversations)) return null

  const seenIds = new Set<string>()
  const conversations = value.conversations
    .map(normalizeConversation)
    .filter((conversation): conversation is Conversation => {
      if (!conversation || seenIds.has(conversation.id)) return false
      seenIds.add(conversation.id)
      return true
    })
    .sort((first, second) => second.updatedAt - first.updatedAt)
    .slice(0, MAX_CONVERSATIONS)

  const activeId = typeof value.activeConversationId === 'string'
    ? value.activeConversationId
    : null
  const activeConversationId = conversations.some(({ id }) => id === activeId)
    ? activeId
    : conversations[0]?.id ?? null

  return { version: 1, activeConversationId, conversations }
}

export function createLocalId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
  } catch {
    // Fall through when the browser blocks access to crypto.
  }

  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function createEmptyConversationStore(): ConversationStoreV1 {
  return { version: 1, activeConversationId: null, conversations: [] }
}

export function loadConversationStore(): ConversationStoreV1 {
  try {
    if (typeof window === 'undefined') return createEmptyConversationStore()
    const serialized = window.localStorage.getItem(CONVERSATION_STORAGE_KEY)
    if (!serialized) return createEmptyConversationStore()
    const parsed: unknown = JSON.parse(serialized)
    return normalizeStore(parsed) ?? createEmptyConversationStore()
  } catch {
    return createEmptyConversationStore()
  }
}

export function saveConversationStore(store: ConversationStoreV1): boolean {
  try {
    if (typeof window === 'undefined') return false
    const safeStore = normalizeStore(store)
    if (!safeStore) return false
    window.localStorage.setItem(CONVERSATION_STORAGE_KEY, JSON.stringify(safeStore))
    return true
  } catch {
    return false
  }
}

export function persistStoppedMessage(
  conversationId: string,
  messageId: string,
  content: string,
): void {
  let parsed: unknown
  try {
    if (typeof window === 'undefined') return
    const serialized = window.localStorage.getItem(CONVERSATION_STORAGE_KEY)
    if (!serialized) return
    parsed = JSON.parse(serialized) as unknown
  } catch {
    return
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.conversations)) return
  const rawConversation = parsed.conversations.find(
    (candidate) => isRecord(candidate) && candidate.id === conversationId,
  )
  if (!isRecord(rawConversation) || !Array.isArray(rawConversation.messages)) return
  const rawMessage = rawConversation.messages.find(
    (candidate) => isRecord(candidate) && candidate.id === messageId,
  )
  if (!isRecord(rawMessage) || rawMessage.status !== 'streaming') return

  const store = normalizeStore(parsed)
  if (!store) return
  const normalizedConversation = store.conversations.find(
    (conversation) => conversation.id === conversationId,
  )
  if (!normalizedConversation?.messages.some((message) => message.id === messageId)) return

  const conversations = store.conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation

    return {
      ...conversation,
      updatedAt: Math.max(Date.now(), conversation.updatedAt),
      messages: conversation.messages.map((message) =>
        message.id === messageId
          ? { ...message, content, status: 'stopped' as const, retryable: true }
          : message,
      ),
    }
  })
  saveConversationStore({ ...store, conversations })
}

export function createConversationTitle(question: string): string {
  const normalized = question.replace(/\s+/g, ' ').trim()
  if (!normalized) return 'New Chat'
  if (normalized.length <= MAX_TITLE_LENGTH) return normalized

  const truncated = normalized.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()
  const wordBoundary = truncated.lastIndexOf(' ')
  return `${(wordBoundary > 24 ? truncated.slice(0, wordBoundary) : truncated).trimEnd()}…`
}
