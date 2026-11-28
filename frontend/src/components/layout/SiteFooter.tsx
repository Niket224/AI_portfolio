import { ArrowUpRight } from 'lucide-react'
import { contactLinks } from '../../data/contact'

const currentYear = new Date().getFullYear()

interface SiteFooterProps {
  name: string
}

export function SiteFooter({ name }: SiteFooterProps) {
  const socialLinks = contactLinks.filter((link) => link.kind === 'external')

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© {currentYear} {name}</span>
        <nav aria-label="Footer social links" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {socialLinks.map((link) => (
            <a
              className="inline-flex min-h-10 items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              href={link.href}
              key={link.id}
              rel="noopener noreferrer"
              target="_blank"
            >
              {link.label}
              <ArrowUpRight aria-hidden="true" size={14} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
