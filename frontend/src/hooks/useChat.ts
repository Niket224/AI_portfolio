import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChatApiError, streamQuestion } from '../services/chatService'
import { createLocalId, persistStoppedMessage } from '../services/conversationStorage'
import type {
  ChatMessage,
  Conversation,
} from '../types/chat'

interface UseChatOptions {
  activeConversation: Conversation | null
  appendMessage: (conversationId: string, message: ChatMessage) => void
  updateMessage: (
    conversationId: string,
    messageId: string,
    updates: Partial<Pick<ChatMessage, 'content' | 'status' | 'retryable'>>,
  ) => void
  createConversation: () => string
}

interface RequestSnapshot {
  conversationId: string
  question: string
  assistantMessageId: string
}

interface ActiveRequest extends RequestSnapshot {
  controller: AbortController
  lifecycle: 'streaming' | 'completed' | 'error' | 'stopped'
  responseContent: string
}

const MAX_QUESTION_LENGTH = 2000

export function describeError(error: unknown): { message: string; retryable: boolean } {
  if (error instanceof ChatApiError) {
    if (error.status === 409) {
      if (error.message === 'A request is already active for this conversation.') {
        return { message: 'The previous request is still finishing. Please retry in a moment.', retryable: true }
      }
      if (error.message === 'The message identifier has already been used.') {
        return { message: 'This message ID has already been used. Submit your question as a new message.', retryable: false }
      }
    }
    return { message: error.message, retryable: true }
  }

  return { message: 'The response was interrupted. Please try again.', retryable: true }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function exceedsQuestionLimit(question: string): boolean {
  if (question.length > MAX_QUESTION_LENGTH * 2) return true

  let length = 0
  for (const _character of question) {
    length += 1
    if (length > MAX_QUESTION_LENGTH) return true
  }
  return false
}

export function useChat({
  activeConversation,
  appendMessage,
  updateMessage,
  createConversation,
}: UseChatOptions) {
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const activeRequestRef = useRef<ActiveRequest | null>(null)
  const requestsByConversationRef = useRef(new Map<string, ActiveRequest>())
  const activeConversationIdRef = useRef<string | null>(activeConversation?.id ?? null)
  const mountedRef = useRef(false)
  const retrySnapshotsRef = useRef(new Map<string, RequestSnapshot>())
  const appendMessageRef = useRef(appendMessage)
  const updateMessageRef = useRef(updateMessage)

  useLayoutEffect(() => {
    activeConversationIdRef.current = activeConversation?.id ?? null
    appendMessageRef.current = appendMessage
    updateMessageRef.current = updateMessage
  }, [activeConversation?.id, appendMessage, updateMessage])

  function cancelRequest(request: ActiveRequest, updateConversationState = true): void {
    if (request.lifecycle === 'streaming') {
      request.lifecycle = 'stopped'
      persistStoppedMessage(
        request.conversationId,
        request.assistantMessageId,
        request.responseContent,
      )
      if (updateConversationState) {
        updateMessageRef.current(request.conversationId, request.assistantMessageId, {
          content: request.responseContent,
          status: 'stopped',
          retryable: true,
        })
      }
      request.controller.abort()
    }

    if (activeRequestRef.current === request) {
      activeRequestRef.current = null
      if (mountedRef.current && updateConversationState) setIsSending(false)
    }

    if (mountedRef.current && updateConversationState) {
      setError(null)
    }
  }

  function cancelActiveRequest(): void {
    const request = activeRequestRef.current
    if (request) cancelRequest(request)
  }

  function isCurrentRequest(request: ActiveRequest): boolean {
    if (!mountedRef.current || activeRequestRef.current !== request) return false
    if (activeConversationIdRef.current !== request.conversationId) {
      cancelRequest(request)
      return false
    }
    return true
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      const request = activeRequestRef.current
      if (request) cancelRequest(request, false)
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const request = activeRequestRef.current
    if (request && request.conversationId !== activeConversation?.id) {
      cancelActiveRequest()
    }
  }, [activeConversation?.id])

  function resetTransientState(): void {
    setDraft('')
    setError(null)
  }

  async function runRequest(snapshot: RequestSnapshot): Promise<void> {
    if (activeRequestRef.current) return
    if (requestsByConversationRef.current.has(snapshot.conversationId)) return
    if (activeConversationIdRef.current !== snapshot.conversationId) return

    const request: ActiveRequest = {
      ...snapshot,
      controller: new AbortController(),
      lifecycle: 'streaming',
      responseContent: '',
    }
    activeRequestRef.current = request
    requestsByConversationRef.current.set(snapshot.conversationId, request)
    setError(null)
    setIsSending(true)

    let startedMessageId: string | null = null
    try {
      for await (const event of streamQuestion(
        {
          conversation_id: snapshot.conversationId,
          message_id: snapshot.assistantMessageId,
          question: snapshot.question,
        },
        request.controller.signal,
      )) {
        if (!isCurrentRequest(request)) return

        if (event.type === 'started') {
          if (
            startedMessageId !== null ||
            event.conversationId !== snapshot.conversationId ||
            !event.messageId
          ) {
            throw new ChatApiError('The assistant returned an invalid streaming response.')
          }
          startedMessageId = event.messageId
          continue
        }

        if (event.type === 'error') {
          const message = event.message.trim().slice(0, 500) ||
            'The assistant could not complete this response.'
          if (event.code === 'ASSISTANT_HIGH_DEMAND') {
            request.lifecycle = 'completed'
            updateMessageRef.current(snapshot.conversationId, snapshot.assistantMessageId, {
              content: message,
              status: 'complete',
              retryable: false,
            })
            break
          }
          request.lifecycle = 'error'
          updateMessageRef.current(snapshot.conversationId, snapshot.assistantMessageId, {
            status: 'error',
            retryable: event.retryable,
          })
          setError(message)
          break
        }

        if (
          startedMessageId === null ||
          event.conversationId !== snapshot.conversationId ||
          event.messageId !== startedMessageId
        ) {
          throw new ChatApiError('The assistant returned an invalid streaming response.')
        }

        if (event.type === 'delta') {
          request.responseContent += event.text
          updateMessageRef.current(snapshot.conversationId, snapshot.assistantMessageId, {
            content: request.responseContent,
          })
          continue
        }

        request.lifecycle = 'completed'
        updateMessageRef.current(snapshot.conversationId, snapshot.assistantMessageId, {
          status: 'complete',
          retryable: false,
        })
        break
      }

      if (request.lifecycle === 'streaming' && isCurrentRequest(request)) {
        const message = 'The response ended before it was complete. You can retry it.'
        request.lifecycle = 'error'
        updateMessageRef.current(snapshot.conversationId, snapshot.assistantMessageId, {
          status: 'error',
          retryable: true,
        })
        setError(message)
      }
    } catch (requestError: unknown) {
      if (!isCurrentRequest(request)) return

      if (request.controller.signal.aborted || isAbortError(requestError)) {
        cancelRequest(request)
      } else {
        const failure = describeError(requestError)
        request.lifecycle = 'error'
        updateMessageRef.current(snapshot.conversationId, snapshot.assistantMessageId, {
          status: 'error',
          retryable: failure.retryable,
        })
        setError(failure.message)
      }
    } finally {
      if (requestsByConversationRef.current.get(snapshot.conversationId) === request) {
        requestsByConversationRef.current.delete(snapshot.conversationId)
      }
      if (activeRequestRef.current === request) {
        activeRequestRef.current = null
        if (mountedRef.current) setIsSending(false)
      }
      if (request.lifecycle === 'completed') {
        retrySnapshotsRef.current.delete(snapshot.assistantMessageId)
      }
    }
  }

  async function sendQuestion(rawQuestion: string): Promise<void> {
    const question = rawQuestion.trim()
    if (!question || activeRequestRef.current) return

    if (exceedsQuestionLimit(question)) {
      setError('Questions can be at most 2,000 characters. Shorten your question before sending.')
      return
    }

    const conversationId = activeConversation?.id ?? createConversation()
    if (requestsByConversationRef.current.has(conversationId)) {
      setError('The previous response is still stopping. Please try again in a moment.')
      return
    }
    setError(null)
    activeConversationIdRef.current = conversationId
    const snapshot: RequestSnapshot = {
      conversationId,
      question,
      assistantMessageId: createLocalId(),
    }

    setDraft('')
    appendMessageRef.current(conversationId, {
      id: createLocalId(),
      role: 'user',
      content: question,
      createdAt: Date.now(),
      status: 'complete',
    })
    appendMessageRef.current(conversationId, {
      id: snapshot.assistantMessageId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      status: 'streaming',
      retryable: false,
    })
    retrySnapshotsRef.current.set(snapshot.assistantMessageId, snapshot)
    await runRequest(snapshot)
  }

  function retryMessage(assistantMessageId: string): void {
    if (activeRequestRef.current || !activeConversation) return
    if (requestsByConversationRef.current.has(activeConversation.id)) {
      setError('The previous response is still stopping. Please try again in a moment.')
      return
    }
    const existingMessage = activeConversation.messages.find(
      (message) => message.id === assistantMessageId,
    )
    if (
      !existingMessage ||
      existingMessage.role !== 'assistant' ||
      (existingMessage.status !== 'error' && existingMessage.status !== 'stopped') ||
      existingMessage.retryable === false
    ) return

    let snapshot = retrySnapshotsRef.current.get(assistantMessageId)
    if (!snapshot) {
      const assistantIndex = activeConversation.messages.findIndex(
        (message) => message.id === assistantMessageId &&
          message.role === 'assistant' &&
          (message.status === 'error' || message.status === 'stopped'),
      )
      const userIndex = activeConversation.messages
        .slice(0, assistantIndex)
        .findLastIndex((message) => message.role === 'user')
      const userMessage = activeConversation.messages[userIndex]
      if (assistantIndex < 0 || userIndex < 0 || !userMessage) return

      snapshot = {
        conversationId: activeConversation.id,
        question: userMessage.content,
        assistantMessageId,
      }
      retrySnapshotsRef.current.set(assistantMessageId, snapshot)
    }

    if (snapshot.conversationId !== activeConversation.id) return
    if (exceedsQuestionLimit(snapshot.question)) {
      setError('Questions can be at most 2,000 characters. Shorten your question before retrying.')
      return
    }
    setError(null)
    updateMessageRef.current(snapshot.conversationId, assistantMessageId, {
      content: '',
      status: 'streaming',
      retryable: false,
    })
    void runRequest(snapshot)
  }

  return {
    cancelActiveRequest,
    draft,
    error,
    isSending,
    messages: activeConversation?.messages ?? [],
    resetTransientState,
    retryMessage,
    sendQuestion,
    setDraft,
  }
}
