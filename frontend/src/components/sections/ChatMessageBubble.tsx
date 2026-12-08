import ReactMarkdown from 'react-markdown'
import type { ChatMessage } from '../../types/chat'

interface ChatMessageBubbleProps {
  message: ChatMessage
  onRetry?: () => void
  retryDisabled?: boolean
}

export function ChatMessageBubble({
  message,
  onRetry,
  retryDisabled = false,
}: ChatMessageBubbleProps) {
  const isUserMessage = message.role === 'user'

  return (
    <article
      aria-label={isUserMessage ? 'Your message' : 'AI assistant response'}
      className={`flex ${isUserMessage ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[82%] sm:px-5 ${
          isUserMessage
            ? 'bg-foreground text-canvas'
            : 'border border-border bg-canvas text-foreground'
        }`}
      >
        {!isUserMessage ? (
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            AI assistant
          </p>
        ) : null}

        {isUserMessage ? (
          <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
        ) : (
          <div className="space-y-3 text-sm leading-6 [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-muted [&_code]:rounded [&_code]:bg-surface [&_code]:px-1.5 [&_code]:py-0.5 [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_p+p]:mt-3 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-surface [&_pre]:p-3 [&_strong]:font-semibold [&_ul]:space-y-1">
            <ReactMarkdown
              components={{
                a: ({ children, href }) => (
                  <a href={href} rel="noreferrer noopener" target="_blank">
                    {children}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
        {!isUserMessage && (message.status === 'error' || message.status === 'stopped') ? (
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-2 text-xs">
            <span className="text-muted">
              {message.status === 'stopped' ? 'Generation stopped.' : 'This response did not complete.'}
            </span>
            {message.retryable !== false ? (
              <button
                aria-label="Retry assistant response"
                className="min-h-8 shrink-0 rounded-lg px-2 font-medium text-foreground underline-offset-4 hover:bg-surface hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                disabled={retryDisabled}
                onClick={onRetry}
                type="button"
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  )
}
