import { LoaderCircle } from 'lucide-react'

export function ChatLoadingIndicator() {
  return (
    <div
      aria-label="Assistant is responding"
      className="flex justify-start"
      role="status"
    >
      <div className="inline-flex items-center gap-2.5 rounded-2xl border border-border bg-canvas px-4 py-3 text-sm text-muted">
        <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
        <span>Waiting for the assistant…</span>
      </div>
    </div>
  )
}
