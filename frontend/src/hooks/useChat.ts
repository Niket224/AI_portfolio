import { useRef, useState } from 'react'
import { askQuestion, ChatApiError } from '../services/chatService'
import { createLocalId } from '../services/conversationStorage'
import type { Conversation, ChatMessage } from '../types/chat'

interface UseChatOptions {
  activeConversation: Conversation | null
  appendMessage: (conversationId: string, message: ChatMessage) => void
  createConversation: () => string
}

function describeError(error: unknown): string {
  if (error instanceof ChatApiError || error instanceof Error) {
    return error.message
  }

  return 'Something went wrong while contacting the assistant. Please try again.'
}

export function useChat({ activeConversation, appendMessage, createConversation }: UseChatOptions) {
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestInProgress = useRef(false)

  function resetTransientState(): void {
    if (requestInProgress.current) {
      return
    }

    setDraft('')
    setError(null)
  }

  async function sendQuestion(rawQuestion: string): Promise<void> {
    const question = rawQuestion.trim()

    if (!question || requestInProgress.current) {
      return
    }

    requestInProgress.current = true
    setDraft('')
    setError(null)
    setIsSending(true)
    const conversationId = activeConversation?.id ?? createConversation()
    appendMessage(conversationId, {
      id: createLocalId(),
      role: 'user',
      content: question,
      createdAt: Date.now(),
      status: 'complete',
    })

    try {
      // The current FastAPI contract accepts only { question }; history remains local until Step 4.
      const response = await askQuestion({ question })
      const answer = response.answer?.trim()

      if (!answer) {
        throw new ChatApiError('The assistant returned an empty answer. Please try again.')
      }

      appendMessage(conversationId, {
        id: createLocalId(),
        role: 'assistant',
        content: answer,
        createdAt: Date.now(),
        status: 'complete',
      })
    } catch (requestError: unknown) {
      setError(describeError(requestError))
    } finally {
      requestInProgress.current = false
      setIsSending(false)
    }
  }

  return {
    draft,
    error,
    isSending,
    messages: activeConversation?.messages ?? [],
    resetTransientState,
    sendQuestion,
    setDraft,
  }
}
