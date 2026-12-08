import {
  ArrowUpRight,
  Bot,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChatLoadingIndicator } from '../../components/sections/ChatLoadingIndicator'
import { ChatMessageBubble } from '../../components/sections/ChatMessageBubble'
import { suggestedQuestionGroups } from '../../data/suggestedQuestions'
import { useChat } from '../../hooks/useChat'
import { useConversations } from '../../hooks/useConversations'
import { ChatComposer } from './ChatComposer'
import { ConversationSidebar } from './ConversationSidebar'

export function AskMyAISection() {
  const {
    activeConversation,
    activeConversationId,
    appendMessage,
    conversations,
    createConversation,
    deleteConversation,
    selectConversation,
    storageUnavailable,
    updateMessage,
  } = useConversations()
  const {
    draft,
    error,
    isSending,
    messages,
    cancelActiveRequest,
    resetTransientState,
    retryMessage,
    sendQuestion,
    setDraft,
  } = useChat({ activeConversation, appendMessage, updateMessage, createConversation })
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null)
  const mobileSidebarWasOpen = useRef(false)
  const restoreMenuFocusOnClose = useRef(true)
  const [isDesktopSidebarVisible, setIsDesktopSidebarVisible] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const hasMessages = messages.length > 0
  const [featuredQuestionGroup, ...additionalQuestionGroups] = suggestedQuestionGroups

  useEffect(() => {
    const messagesContainer = messagesContainerRef.current
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight
    }
  }, [messages, isSending, error])

  useEffect(() => {
    if (!isMobileSidebarOpen) {
      if (mobileSidebarWasOpen.current) {
        mobileSidebarWasOpen.current = false
        if (restoreMenuFocusOnClose.current) {
          mobileMenuTriggerRef.current?.focus()
        }
        restoreMenuFocusOnClose.current = true
      }
      return
    }

    mobileSidebarWasOpen.current = true
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleWindowKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMobileSidebarOpen(false)
      }
    }

    window.addEventListener('keydown', handleWindowKeyDown)
    const focusFrame = window.requestAnimationFrame(() => {
      mobileDrawerRef.current
        ?.querySelector<HTMLElement>('button:not([disabled]), a[href]')
        ?.focus()
    })

    return () => {
      window.cancelAnimationFrame(focusFrame)
      window.removeEventListener('keydown', handleWindowKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isMobileSidebarOpen])

  function closeMobileSidebar(restoreMenuFocus = true) {
    restoreMenuFocusOnClose.current = restoreMenuFocus
    setIsMobileSidebarOpen(false)
  }

  function handleDrawerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab') {
      return
    }

    const focusableElements = mobileDrawerRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (!focusableElements?.length) {
      return
    }

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault()
      lastElement?.focus()
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault()
      firstElement?.focus()
    }
  }

  function handleNewChat() {
    cancelActiveRequest()
    createConversation()
    resetTransientState()
    messagesContainerRef.current?.scrollTo({ top: 0 })
  }

  function handleConversationSelect(conversationId: string) {
    if (conversationId !== activeConversationId) {
      cancelActiveRequest()
    }
    selectConversation(conversationId)
    resetTransientState()
    messagesContainerRef.current?.scrollTo({ top: 0 })
  }

  function handleConversationDelete(conversationId: string) {
    if (conversationId === activeConversationId) {
      cancelActiveRequest()
    }
    deleteConversation(conversationId)
    resetTransientState()
    messagesContainerRef.current?.scrollTo({ top: 0 })
  }

  return (
    <section
      aria-labelledby="chat-workspace-title"
      className="flex min-h-[calc(100svh-4.5rem)] flex-1 flex-col border-b border-border bg-canvas"
      id="ask-ai"
    >
      <div className="mx-auto flex min-h-[32rem] w-full max-w-7xl flex-1 border-x border-border">
        {isDesktopSidebarVisible ? (
          <div className="hidden lg:block">
            <ConversationSidebar
              activeConversationId={activeConversationId}
              conversations={conversations}
              isNewChatDisabled={false}
              onDeleteConversation={handleConversationDelete}
              onNewChat={handleNewChat}
              onSelectConversation={handleConversationSelect}
              storageUnavailable={storageUnavailable}
            />
          </div>
        ) : null}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                aria-controls={isMobileSidebarOpen ? 'mobile-conversation-drawer' : undefined}
                aria-expanded={isMobileSidebarOpen}
                aria-label="Open conversations sidebar"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
                onClick={() => setIsMobileSidebarOpen(true)}
                ref={mobileMenuTriggerRef}
                type="button"
              >
                <Menu aria-hidden="true" size={19} />
              </button>
              <button
                aria-label={isDesktopSidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
                className="hidden size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:inline-flex"
                onClick={() => setIsDesktopSidebarVisible((visible) => !visible)}
                type="button"
              >
                {isDesktopSidebarVisible ? (
                  <PanelLeftClose aria-hidden="true" size={19} />
                ) : (
                  <PanelLeftOpen aria-hidden="true" size={19} />
                )}
              </button>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-surface text-foreground">
                <Bot aria-hidden="true" size={18} strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <h1
                  className="truncate text-sm font-semibold text-foreground sm:text-base"
                  id="chat-workspace-title"
                >
                  Niket’s AI
                </h1>
                <p className="truncate text-xs text-muted">
                  Resume and professional profile assistant
                </p>
              </div>
            </div>
            <a
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-3 sm:text-sm"
              href="#home"
            >
              <span>Back to portfolio</span>
              <ArrowUpRight aria-hidden="true" size={14} />
            </a>
          </header>

          <div
            aria-label="Conversation messages"
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6 sm:py-8"
            ref={messagesContainerRef}
            role="log"
          >
            {!hasMessages ? (
              <div className="m-auto w-full max-w-3xl py-4 sm:py-8">
                <div className="mx-auto max-w-2xl text-center">
                  <h2 className="text-2xl font-semibold tracking-[-0.04em] text-foreground sm:text-3xl">
                    How can I help you?
                  </h2>
                  <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base sm:leading-7">
                    Ask about my projects, skills, technical decisions, experience, and career goals.
                    Answers are grounded in my resume and professional profile.
                  </p>
                </div>

                <div className="mt-7 grid gap-2 sm:mt-8 sm:grid-cols-2">
                  {featuredQuestionGroup.questions.map((question) => (
                    <button
                      className="min-h-12 rounded-xl border border-border bg-surface px-4 py-3 text-left text-sm leading-5 text-foreground transition-colors hover:border-muted hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
                      disabled={isSending}
                      key={question}
                      onClick={() => void sendQuestion(question)}
                      type="button"
                    >
                      {question}
                    </button>
                  ))}
                </div>

                {additionalQuestionGroups.length > 0 ? (
                  <details className="group mt-4 text-center">
                    <summary className="inline-flex min-h-10 cursor-pointer items-center rounded-lg px-3 text-sm text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                      More suggested questions
                    </summary>
                    <div className="mt-4 grid gap-5 text-left sm:grid-cols-2">
                      {additionalQuestionGroups.map((group) => (
                        <section aria-label={group.title} key={group.title}>
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                            {group.title}
                          </h3>
                          <ul className="mt-2 space-y-2">
                            {group.questions.map((question) => (
                              <li key={question}>
                                <button
                                  className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-left text-sm leading-5 text-foreground hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
                                  disabled={isSending}
                                  onClick={() => void sendQuestion(question)}
                                  type="button"
                                >
                                  {question}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </section>
                      ))}
                    </div>
                  </details>
                ) : null}
              </div>
            ) : (
              <div className="mx-auto w-full max-w-3xl space-y-5 py-2 sm:space-y-6">
                {messages.map((message) => (
                  <ChatMessageBubble
                    key={message.id}
                    message={message}
                    onRetry={() => retryMessage(message.id)}
                    retryDisabled={isSending}
                  />
                ))}
                {isSending ? <ChatLoadingIndicator /> : null}
              </div>
            )}
            {error ? (
              <div
                className="mx-auto mt-4 flex w-full max-w-3xl items-start gap-2.5 rounded-xl border border-error/25 bg-error/5 p-3 text-sm leading-6 text-error"
                id="chat-error"
                role="alert"
              >
                <span aria-hidden="true" className="mt-1 shrink-0">!</span>
                <p>{error}</p>
              </div>
            ) : null}
          </div>

          <div className="shrink-0 border-t border-border bg-canvas px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-4">
            <div className="mx-auto max-w-3xl">
              <ChatComposer
                draft={draft}
                isSending={isSending}
                onDraftChange={setDraft}
                onSubmit={() => void sendQuestion(draft)}
                onStop={cancelActiveRequest}
              />
              <p className="px-2 pt-2 text-center text-[11px] leading-4 text-muted sm:text-xs">
                Responses are grounded in my resume and professional profile. Earlier completed messages in this conversation are used as context.
              </p>
            </div>
          </div>
        </div>
      </div>

      {isMobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            aria-label="Dismiss conversations sidebar backdrop"
            className="absolute inset-0 bg-black/40"
            onClick={() => closeMobileSidebar()}
            type="button"
          />
          <div
            aria-label="Recent conversations"
            aria-modal="true"
            className="relative h-full pt-[env(safe-area-inset-top)]"
            id="mobile-conversation-drawer"
            onKeyDown={handleDrawerKeyDown}
            ref={mobileDrawerRef}
            role="dialog"
            tabIndex={-1}
          >
            <ConversationSidebar
              activeConversationId={activeConversationId}
              conversations={conversations}
              isNewChatDisabled={false}
              onClose={closeMobileSidebar}
              onDeleteConversation={handleConversationDelete}
              onNavigateAway={() => closeMobileSidebar(false)}
              onNewChat={handleNewChat}
              onSelectConversation={handleConversationSelect}
              storageUnavailable={storageUnavailable}
            />
          </div>
        </div>
      ) : null}
    </section>
  )
}
