import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import type { Theme } from '../../types/theme'
import { ThemeToggle } from './ThemeToggle'

interface SiteHeaderProps {
  name: string
  theme: Theme
  onToggleTheme: () => void
}

interface NavigationItem {
  label: string
  href: string
  download?: string
}

const navigationItems: readonly NavigationItem[] = [
  { label: 'Home', href: '#ask-ai' },
  { label: 'About', href: '#home' },
  { label: 'Ask My AI', href: '#ask-ai' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Education', href: '#education' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Contact', href: '#contact' },
  { label: 'Resume', href: '/Niket_Kumar_Resume.pdf', download: 'Niket_Kumar_Resume.pdf' },
]

export function SiteHeader({ name, theme, onToggleTheme }: SiteHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <header className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="flex min-h-18 items-center justify-between gap-4">
          <a
            aria-label={`${name} home`}
            className="flex min-w-0 items-center gap-3 rounded-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            href="#ask-ai"
            onClick={() => setIsMenuOpen(false)}
          >
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-xs font-semibold tracking-wide"
            >
              NK
            </span>
            <span className="truncate text-sm font-medium tracking-tight sm:text-base">
              {name}
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-4 xl:gap-5 lg:flex">
            {navigationItems.map(({ download, href, label }) => (
              <a
                className="rounded-sm text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                download={download}
                href={href}
                key={label}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle onToggle={onToggleTheme} theme={theme} />
            <button
              aria-controls="mobile-navigation"
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
              onClick={() => setIsMenuOpen((open) => !open)}
              type="button"
            >
              {isMenuOpen ? (
                <X aria-hidden="true" size={18} strokeWidth={1.8} />
              ) : (
                <Menu aria-hidden="true" size={18} strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="border-t border-border py-3 lg:hidden"
          hidden={!isMenuOpen}
          id="mobile-navigation"
        >
          <ul className="flex flex-col">
            {navigationItems.map(({ download, href, label }) => (
              <li key={label}>
                <a
                  className="block rounded-sm py-3 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  download={download}
                  href={href}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
