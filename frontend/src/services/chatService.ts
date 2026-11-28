import { buildApiUrl } from './api'
import type { ChatRequest, ChatResponse } from '../types/chat'

export class ChatApiError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ChatApiError'
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isChatResponse(value: unknown): value is ChatResponse {
  return (
    isRecord(value) &&
    'answer' in value &&
    (typeof value.answer === 'string' || value.answer === null)
  )
}

function messageFromErrorBody(body: unknown, status: number): string {
  if (isRecord(body) && 'detail' in body) {
    const detail = body.detail

    if (typeof detail === 'string') {
      return detail
    }

    if (Array.isArray(detail)) {
      const firstError = detail[0]
      if (isRecord(firstError) && typeof firstError.msg === 'string') {
        return firstError.msg
      }
    }
  }

  if (typeof body === 'string' && body.trim() && !body.trimStart().startsWith('<')) {
    return body.trim()
  }

  return `The assistant request failed (HTTP ${status}). Please try again.`
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text()

  if (!text.trim()) {
    return null
  }

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

export async function askQuestion(request: ChatRequest): Promise<ChatResponse> {
  const question = request.question.trim()

  if (!question) {
    throw new ChatApiError('Enter a question before sending.')
  }

  let response: Response

  try {
    response = await fetch(buildApiUrl('/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    })
  } catch (error) {
    throw new ChatApiError(
      'Unable to reach the assistant. Check that the FastAPI backend is running.',
      undefined,
      { cause: error },
    )
  }

  const body = await readResponseBody(response)

  if (!response.ok) {
    throw new ChatApiError(messageFromErrorBody(body, response.status), response.status)
  }

  if (!isChatResponse(body)) {
    throw new ChatApiError('The assistant returned an unexpected response.')
  }

  return body
}
