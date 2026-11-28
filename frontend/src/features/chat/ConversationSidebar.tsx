import { Bot, MessageSquarePlus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import type { Conversation } from '../../types/chat'

interface ConversationSidebarProps {
  isNewChatDisabled: boolean
  conversations: readonly Conversation[]
  activeConversationId: string | null
  storageUnavailable: boolean
  onNewChat: () => void
  onSelectConversation: (conversationId: string) => void
  onDeleteConversation: (conversationId: string) => void
  onClose?: () => void
  onNavigateAway?: () => void
}

export function ConversationSidebar({
  isNewChatDisabled,
  conversations,
  activeConversationId,
  storageUnavailable,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onClose,
  onNavigateAway,
}: ConversationSidebarProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  function handleNewChat() {
    onNewChat()
    setPendingDeleteId(null)
    onClose?.()
  }

  return (
    <aside
      aria-label="AI assistant sidebar"
      className="flex h-full w-[min(19rem,86vw)] shrink-0 flex-col border-r border-border bg-surface"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-canvas text-foreground">
            <Bot aria-hidden="true" size={18} strokeWidth={1.8} />
          </span>
          <span className="truncate text-sm font-semibold text-foreground">Niket’s AI</span>
        </div>
        {onClose ? (
          <button
            aria-label="Close conversations sidebar"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        ) : null}
      </div>

      <div className="px-3 pb-5">
        <button
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-canvas px-3 text-sm font-medium text-foreground transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isNewChatDisabled}
          onClick={handleNewChat}
          type="button"
        >
          <MessageSquarePlus aria-hidden="true" size={17} strokeWidth={1.8} />
          New Chat
        </button>
      </div>

      <div className="px-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
          Recent conversations
        </h2>
      </div>
      <div className="min-h-40 flex-1 overflow-y-auto px-2 py-3">
        {storageUnavailable ? (
          <p className="mx-2 mb-3 rounded-lg border border-border px-3 py-2 text-xs leading-5 text-muted" role="status">
            Browser storage is unavailable. Conversations may not persist after refresh.
          </p>
        ) : null}
        {conversations.length === 0 ? (
          <div className="flex h-full min-h-32 items-center justify-center px-4 py-8 text-center">
            <p className="max-w-52 text-sm leading-6 text-muted">
              No saved conversations yet. Start a chat and it will appear here.
            </p>
          </div>
        ) : (
          <ul aria-label="Recent conversations" className="space-y-1">
            {conversations.map((conversation) => {
              const isActive = conversation.id === activeConversationId
              const isConfirmingDelete = pendingDeleteId === conversation.id

              return (
                <li className="group relative" key={conversation.id}>
                  <button
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-h-10 w-full truncate rounded-lg px-3 py-2 pr-10 text-left text-sm transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? 'bg-canvas font-medium text-foreground' : 'text-muted hover:text-foreground'}`}
                    disabled={isNewChatDisabled}
                    onClick={() => {
                      onSelectConversation(conversation.id)
                      setPendingDeleteId(null)
                      onClose?.()
                    }}
                    title={conversation.title}
                    type="button"
                  >
                    {conversation.title}
                  </button>
                  {isConfirmingDelete ? (
                    <div className="absolute inset-y-0 right-1 flex items-center gap-1 bg-surface pl-1" role="group" aria-label={`Confirm deletion of ${conversation.title}`}>
                      <button
                        aria-label={`Confirm delete ${conversation.title}`}
                        className="rounded px-1.5 py-1 text-xs font-medium text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-accent"
                        disabled={isNewChatDisabled}
                        onClick={() => {
                          onDeleteConversation(conversation.id)
                          setPendingDeleteId(null)
                        }}
                        type="button"
                      >
                        Delete
                      </button>
                      <button
                        aria-label={`Cancel deleting ${conversation.title}`}
                        className="rounded px-1.5 py-1 text-xs text-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-accent"
                        onClick={() => setPendingDeleteId(null)}
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      aria-label={`Delete conversation: ${conversation.title}`}
                      className="absolute right-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted opacity-100 hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      disabled={isNewChatDisabled}
                      onClick={() => setPendingDeleteId(conversation.id)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={15} />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <footer className="border-t border-border px-4 py-4">
        <p className="text-sm font-medium text-foreground">Niket Kumar</p>
        <a
          className="mt-1 inline-flex min-h-9 items-center text-sm text-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          href="#home"
          onClick={() => (onNavigateAway ?? onClose)?.()}
        >
          Back to portfolio
        </a>
      </footer>
    </aside>
  )
}
