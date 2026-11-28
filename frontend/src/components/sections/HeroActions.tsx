import { ArrowUpRight, Briefcase, Code, FileDown, Mail } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PortfolioProfile } from '../../types/profile'

interface HeroActionLinkProps {
  label: string
  href: string | null
  icon: LucideIcon
  variant: 'primary' | 'secondary'
  download?: string
  placeholderTitle?: string
}

interface HeroActionsProps {
  links: PortfolioProfile['links']
}

const baseClasses =
  'inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const variantClasses: Record<HeroActionLinkProps['variant'], string> = {
  primary: 'bg-foreground text-canvas hover:bg-muted',
  secondary: 'border border-border bg-surface text-foreground hover:border-muted',
}

function HeroActionLink({
  href,
  download,
  icon: Icon,
  label,
  placeholderTitle,
  variant,
}: HeroActionLinkProps) {
  const className = `${baseClasses} ${variantClasses[variant]}`

  if (href === null) {
    return (
      <button
        className={`${className} cursor-not-allowed opacity-55`}
        disabled
        title={placeholderTitle}
        type="button"
      >
        <Icon aria-hidden="true" size={16} strokeWidth={1.8} />
        {label}
      </button>
    )
  }

  const opensInNewTab = download === undefined && !href.startsWith('mailto:')

  return (
    <a
      className={className}
      download={download}
      href={href}
      rel={opensInNewTab ? 'noreferrer noopener' : undefined}
      target={opensInNewTab ? '_blank' : undefined}
    >
      <Icon aria-hidden="true" size={16} strokeWidth={1.8} />
      {label}
      <ArrowUpRight aria-hidden="true" className="-mr-1" size={14} strokeWidth={1.8} />
      {opensInNewTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  )
}

export function HeroActions({ links }: HeroActionsProps) {
  const contactHref = links.email === null ? null : `mailto:${links.email}`

  return (
    <div className="mt-8" id="hero-actions">
      <div className="flex flex-wrap gap-3">
        <HeroActionLink
          download="Niket_Kumar_Resume.pdf"
          href={links.resumeUrl}
          icon={FileDown}
          label="Download Resume"
          variant="primary"
        />
        <HeroActionLink
          href={links.githubUrl}
          icon={Code}
          label="GitHub"
          variant="secondary"
        />
        <HeroActionLink
          href={links.linkedInUrl}
          icon={Briefcase}
          label="LinkedIn"
          variant="secondary"
        />
        <HeroActionLink
          href={contactHref}
          icon={Mail}
          label="Contact"
          placeholderTitle="Email link will be added when available"
          variant="secondary"
        />
      </div>
      {links.resumeUrl === null ? (
        <p className="mt-3 text-xs text-muted">
          Resume link will be added when available.
        </p>
      ) : null}
    </div>
  )
}
