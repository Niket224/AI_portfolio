import { ArrowUp, Square } from 'lucide-react'
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react'

interface ChatComposerProps {
  draft: string
  isSending: boolean
  onDraftChange: (value: string) => void
  onSubmit: () => void
  onStop: () => void
}

export function ChatComposer({
  draft,
  isSending,
  onDraftChange,
  onSubmit,
  onStop,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`
  }, [draft])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <form
      className="rounded-2xl border border-border bg-surface p-2 shadow-sm focus-within:border-muted"
      onSubmit={handleSubmit}
    >
      <label className="sr-only" htmlFor="ask-ai-input">
        Your message
      </label>
      <textarea
        aria-describedby="chat-composer-hint"
        autoComplete="off"
        className="block max-h-40 min-h-12 w-full resize-none overflow-y-auto bg-transparent px-3 py-3 text-sm leading-6 text-foreground outline-none placeholder:text-muted focus-visible:outline-none"
        id="ask-ai-input"
        onChange={(event) => onDraftChange(event.currentTarget.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message Niket’s AI…"
        ref={textareaRef}
        rows={1}
        value={draft}
      />
      <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1">
        <p className="text-xs leading-5 text-muted" id="chat-composer-hint">
          Enter to send · Shift + Enter for a new line · 2,000 characters max
        </p>
        <button
          aria-label={isSending ? 'Stop generating' : 'Send message'}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground text-canvas transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          disabled={!isSending && !draft.trim()}
          onClick={isSending ? onStop : undefined}
          type={isSending ? 'button' : 'submit'}
        >
          {isSending ? (
            <Square aria-hidden="true" fill="currentColor" size={15} strokeWidth={1.5} />
          ) : (
            <ArrowUp aria-hidden="true" size={18} strokeWidth={2} />
          )}
        </button>
      </div>
    </form>
  )
}
