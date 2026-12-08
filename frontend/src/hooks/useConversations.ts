import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChatMessage, Conversation, ConversationStoreV1 } from '../types/chat'
import {
  createConversationTitle,
  createLocalId,
  loadConversationStore,
  MAX_CONVERSATIONS,
  MAX_MESSAGES_PER_CONVERSATION,
  saveConversationStore,
} from '../services/conversationStorage'

export interface UseConversationsResult {
  activeConversation: Conversation | null
  activeConversationId: string | null
  conversations: Conversation[]
  storageUnavailable: boolean
  appendMessage: (conversationId: string, message: ChatMessage) => void
  updateMessage: (
    conversationId: string,
    messageId: string,
    updates: Partial<Pick<ChatMessage, 'content' | 'status' | 'retryable'>>,
  ) => void
  createConversation: () => string
  deleteConversation: (conversationId: string) => void
  selectConversation: (conversationId: string) => void
}

export function useConversations(): UseConversationsResult {
  const [store, setStore] = useState<ConversationStoreV1>(loadConversationStore)
  const [storageUnavailable, setStorageUnavailable] = useState(false)
  const storeRef = useRef(store)

  useEffect(() => {
    setStorageUnavailable(!saveConversationStore(storeRef.current))
  }, [])

  function commitStore(
    update: (current: ConversationStoreV1) => ConversationStoreV1,
  ): void {
    const current = storeRef.current
    const next = update(current)
    if (next === current) return

    storeRef.current = next
    const unavailable = !saveConversationStore(next)
    setStore(next)
    setStorageUnavailable(unavailable)
  }

  const conversations = useMemo(
    () => [...store.conversations].sort((first, second) => second.updatedAt - first.updatedAt),
    [store.conversations],
  )
  const activeConversation = conversations.find(({ id }) => id === store.activeConversationId) ?? null

  function createConversation(): string {
    const now = Date.now()
    const id = createLocalId()
    const conversation: Conversation = {
      id,
      title: 'New Chat',
      createdAt: now,
      updatedAt: now,
      messages: [],
    }

    commitStore((current) => ({
      version: 1,
      activeConversationId: id,
      conversations: [conversation, ...current.conversations].slice(0, MAX_CONVERSATIONS),
    }))
    return id
  }

  function selectConversation(conversationId: string): void {
    commitStore((current) => {
      if (!current.conversations.some(({ id }) => id === conversationId)) return current
      return { ...current, activeConversationId: conversationId }
    })
  }

  function deleteConversation(conversationId: string): void {
    commitStore((current) => {
      const remaining = current.conversations.filter(({ id }) => id !== conversationId)
      if (remaining.length === current.conversations.length) return current
      const nextActiveId = current.activeConversationId === conversationId
        ? [...remaining].sort((first, second) => second.updatedAt - first.updatedAt)[0]?.id ?? null
        : current.activeConversationId

      return { ...current, activeConversationId: nextActiveId, conversations: remaining }
    })
  }

  function appendMessage(conversationId: string, message: ChatMessage): void {
    commitStore((current) => {
      let foundConversation = false
      const conversations = current.conversations.map((conversation) => {
        if (conversation.id !== conversationId) return conversation
        foundConversation = true
        const hasUserMessage = conversation.messages.some(({ role }) => role === 'user')
        const title = message.role === 'user' && !hasUserMessage
          ? createConversationTitle(message.content)
          : conversation.title

        return {
          ...conversation,
          title,
          updatedAt: Math.max(Date.now(), conversation.updatedAt),
          messages: [...conversation.messages, message].slice(-MAX_MESSAGES_PER_CONVERSATION),
        }
      })
      return foundConversation ? { ...current, conversations } : current
    })
  }

  function updateMessage(
    conversationId: string,
    messageId: string,
    updates: Partial<Pick<ChatMessage, 'content' | 'status' | 'retryable'>>,
  ): void {
    commitStore((current) => {
      let changed = false
      const conversations = current.conversations.map((conversation) => {
        if (conversation.id !== conversationId) return conversation
        const target = conversation.messages.find((message) => message.id === messageId)
        if (!target) return conversation
        if (updates.status === 'stopped' && target.status !== 'streaming') return conversation

        changed = true
        return {
          ...conversation,
          updatedAt: Math.max(Date.now(), conversation.updatedAt),
          messages: conversation.messages.map((message) =>
            message.id === messageId ? { ...message, ...updates } : message,
          ),
        }
      })
      return changed ? { ...current, conversations } : current
    })
  }

  return {
    activeConversation,
    activeConversationId: store.activeConversationId,
    conversations,
    storageUnavailable,
    appendMessage,
    updateMessage,
    createConversation,
    deleteConversation,
    selectConversation,
  }
}
