import type { ContactLink } from '../types/portfolioSections'

export const contactDetails = {
  email: {
    id: 'email',
    label: 'Email',
    value: 'niketkumar2304@gmail.com',
    href: 'mailto:niketkumar2304@gmail.com',
    kind: 'email',
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    value: 'linkedin.com/in/niket-kumar-1032222b8',
    href: 'https://www.linkedin.com/in/niket-kumar-1032222b8',
    kind: 'external',
  },
  github: {
    id: 'github',
    label: 'GitHub',
    value: 'github.com/Niket224',
    href: 'https://github.com/Niket224',
    kind: 'external',
  },
} as const satisfies Record<ContactLink['id'], ContactLink>

export const contactLinks = [
  contactDetails.email,
  contactDetails.linkedin,
  contactDetails.github,
] as const satisfies readonly ContactLink[]
