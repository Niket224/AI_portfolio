import { Moon, Sun } from 'lucide-react'
import type { Theme } from '../../types/theme'

interface ThemeToggleProps {
  theme: Theme
  onToggle: () => void
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  const Icon = theme === 'dark' ? Sun : Moon

  return (
    <button
      aria-label={`Switch to ${nextTheme} theme`}
      aria-pressed={theme === 'dark'}
      className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-foreground hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      onClick={onToggle}
      title={`Switch to ${nextTheme} theme`}
      type="button"
    >
      <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
      <span className="sr-only">Switch to {nextTheme} theme</span>
    </button>
  )
}
