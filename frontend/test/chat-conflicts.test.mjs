import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let streamQuestion
let describeError

before(async () => {
  server = await createServer({
    configFile: false,
    envDir: false,
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  streamQuestion = (await server.ssrLoadModule('/src/services/chatService.ts')).streamQuestion
  describeError = (await server.ssrLoadModule('/src/hooks/useChat.ts')).describeError
})

after(async () => { await server?.close() })

for (const [status, detail, message, retryable] of [
  [409, 'A request is already active for this conversation.', /previous request is still finishing/i, true],
  [409, 'The message identifier has already been used.', /submit your question as a new message/i, false],
  [503, 'The assistant is temporarily unavailable.', /temporarily unavailable/i, true],
]) {
  test(detail, async (t) => {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ detail }, { status }))
    const stream = streamQuestion(
      { conversation_id: 'conversation', message_id: 'message', question: 'Question?' },
      new AbortController().signal,
    )
    await assert.rejects(stream.next(), (error) => {
      assert.equal(error.status, status)
      assert.equal(error.message, detail)
      const failure = describeError(error)
      assert.match(failure.message, message)
      assert.equal(failure.retryable, retryable)
      return true
    })
  })
}
