import { ArrowUpRight, BriefcaseBusiness, CodeXml, Mail } from 'lucide-react'
import type { ReactNode } from 'react'
import { contactLinks } from '../data/contact'
import { SectionHeading } from '../components/sections/SectionHeading'

const contactIcons: Record<(typeof contactLinks)[number]['id'], ReactNode> = {
  email: <Mail aria-hidden="true" size={20} strokeWidth={1.8} />,
  linkedin: <BriefcaseBusiness aria-hidden="true" size={20} strokeWidth={1.8} />,
  github: <CodeXml aria-hidden="true" size={20} strokeWidth={1.8} />,
}

export function ContactSection() {
  return (
    <section
      aria-labelledby="contact-title"
      className="border-t border-border bg-surface/40 px-5 py-20 sm:px-8 sm:py-24"
      id="contact"
    >
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeading
          description="I’m open to opportunities and conversations about backend, full-stack, and AI engineering. If you’d like to discuss a role, project, or collaboration, feel free to reach out."
          id="contact-title"
          title="Let’s connect"
        />

        <ul className="mt-9 grid gap-3 sm:grid-cols-2 xl:mt-11 xl:grid-cols-3">
          {contactLinks.map((link) => (
            <li key={link.id}>
              <a
                aria-label={`${link.label}: ${link.value}${link.kind === 'external' ? ' (opens in a new tab)' : ''}`}
                className="group flex min-h-16 items-center gap-4 rounded-xl border border-border bg-surface px-4 py-4 text-foreground transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-5"
                href={link.href}
                rel={link.kind === 'external' ? 'noopener noreferrer' : undefined}
                target={link.kind === 'external' ? '_blank' : undefined}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border text-muted">
                  {contactIcons[link.id]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{link.label}</span>
                  <span className="block break-all text-sm text-muted">{link.value}</span>
                </span>
                {link.kind === 'external' ? (
                  <ArrowUpRight aria-hidden="true" className="shrink-0 text-muted" size={16} />
                ) : null}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
