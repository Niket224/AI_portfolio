import type { PortfolioProfile } from '../types/profile'
import { contactDetails } from './contact'

export const profile = {
  name: 'Niket Kumar',
  headline: 'I build software that solves real-world problems.',
  introduction:
    'I am a Computer Science student interested in backend systems, full-stack applications and AI-powered solutions. I enjoy understanding real problems and building practical technology to solve them.',
  degree: 'B.Tech Computer Science and Engineering',
  college: 'IIIT Agartala',
  graduationYear: 2027,
  careerInterests: [
    'Backend engineering',
    'Full-stack development',
    'AI and Generative AI',
    'Forward Deployed Engineering',
  ],
  links: {
    resumeUrl: '/Niket_Kumar_Resume.pdf',
    email: contactDetails.email.value,
    githubUrl: contactDetails.github.href,
    linkedInUrl: contactDetails.linkedin.href,
  },
} satisfies PortfolioProfile
