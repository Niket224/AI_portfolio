import { buildApiUrl } from './api'
import type {
  ChatRequest,
  ChatResponse,
  ChatStreamEvent,
  ChatStreamRequest,
} from '../types/chat'

export class ChatApiError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ChatApiError'
    this.status = status
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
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
      credentials: 'include',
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

function parseStreamEvent(eventName: string, serializedData: string): ChatStreamEvent | null {
  if (!['started', 'delta', 'completed', 'error'].includes(eventName)) {
    return null
  }

  let value: unknown
  try {
    value = JSON.parse(serializedData) as unknown
  } catch {
    throw new ChatApiError('The assistant returned malformed streaming data.')
  }

  if (!isRecord(value)) {
    throw new ChatApiError('The assistant returned malformed streaming data.')
  }

  if (eventName === 'error') {
    if (
      typeof value.code !== 'string' ||
      typeof value.message !== 'string' ||
      typeof value.retryable !== 'boolean'
    ) {
      throw new ChatApiError('The assistant returned malformed streaming data.')
    }

    return {
      type: 'error',
      code: value.code,
      message: value.message,
      retryable: value.retryable,
    }
  }

  if (typeof value.conversationId !== 'string' || typeof value.messageId !== 'string') {
    throw new ChatApiError('The assistant returned malformed streaming data.')
  }

  if (eventName === 'started') {
    return {
      type: 'started',
      conversationId: value.conversationId,
      messageId: value.messageId,
    }
  }

  if (eventName === 'delta') {
    if (typeof value.text !== 'string') {
      throw new ChatApiError('The assistant returned malformed streaming data.')
    }

    return {
      type: 'delta',
      conversationId: value.conversationId,
      messageId: value.messageId,
      text: value.text,
    }
  }

  if (value.finishReason !== null && typeof value.finishReason !== 'string') {
    throw new ChatApiError('The assistant returned malformed streaming data.')
  }

  return {
    type: 'completed',
    conversationId: value.conversationId,
    messageId: value.messageId,
    finishReason: value.finishReason,
  }
}

export async function* parseSseStream(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ChatStreamEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let eventName = ''
  let dataLines: string[] = []
  let firstLine = true

  function dispatch(): ChatStreamEvent | null {
    const name = eventName
    const data = dataLines.join('\n')
    eventName = ''
    dataLines = []
    return data ? parseStreamEvent(name, data) : null
  }

  function consumeLine(line: string): ChatStreamEvent | null {
    if (firstLine) {
      firstLine = false
      line = line.replace(/^\uFEFF/, '')
    }

    if (!line) return dispatch()
    if (line.startsWith(':')) return null

    const separator = line.indexOf(':')
    const field = separator < 0 ? line : line.slice(0, separator)
    let value = separator < 0 ? '' : line.slice(separator + 1)
    if (value.startsWith(' ')) value = value.slice(1)

    if (field === 'event') {
      eventName = value
    } else if (field === 'data') {
      dataLines.push(value)
    }

    return null
  }

  try {
    let done = false
    while (!done) {
      const result = await reader.read()
      done = result.done
      buffer += done ? decoder.decode() : decoder.decode(result.value, { stream: true })

      while (buffer.length > 0) {
        const lineEnd = buffer.search(/[\r\n]/)
        if (lineEnd < 0) break
        if (buffer[lineEnd] === '\r' && lineEnd === buffer.length - 1 && !done) break

        const line = buffer.slice(0, lineEnd)
        const delimiterLength = buffer[lineEnd] === '\r' && buffer[lineEnd + 1] === '\n' ? 2 : 1
        buffer = buffer.slice(lineEnd + delimiterLength)
        const event = consumeLine(line)
        if (event) yield event
      }

      if (done) {
        if (buffer.length > 0) {
          const event = consumeLine(buffer)
          buffer = ''
          if (event) yield event
        }
        const finalEvent = dispatch()
        if (finalEvent) yield finalEvent
      }
    }
  } finally {
    try {
      await reader.cancel()
    } catch {
      // The fetch may already have cancelled or closed the response body.
    }
    reader.releaseLock()
  }
}

export async function* streamQuestion(
  request: ChatStreamRequest,
  signal: AbortSignal,
): AsyncGenerator<ChatStreamEvent> {
  let response: Response
  try {
    response = await fetch(buildApiUrl('/chat/stream'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
      credentials: 'include',
    })
  } catch (error: unknown) {
    if (signal.aborted || isAbortError(error)) throw error
    throw new ChatApiError('Unable to reach the assistant. Check your connection and try again.')
  }

  if (!response.ok) {
    const body = await readResponseBody(response)
    throw new ChatApiError(messageFromErrorBody(body, response.status), response.status)
  }

  if (!response.body) {
    throw new ChatApiError('The assistant did not return a streaming response.')
  }

  yield* parseSseStream(response.body)
}
