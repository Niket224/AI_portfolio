import type { PortfolioProject } from '../types/project'

export const projects = [
  {
    id: 'intellimeet',
    name: 'IntelliMeet',
    description:
      'An AI-powered meeting assistant built as a team project for meeting and collaboration workflows.',
    technologies: ['MERN stack', 'WebRTC', 'Socket.IO', 'OpenAI integrations'],
    githubUrl: 'https://github.com/Niket224/IntellMeet',
    demoUrl: null,
    teamLabel: 'Team project',
    impactSummary: null,
    details: {
      problem: 'Build an AI-powered assistant for meeting and collaboration workflows.',
      solution:
        'A team-built application using the MERN stack, WebRTC, Socket.IO, and OpenAI integrations.',
      applicationFlow: null,
      personalContribution: 'Backend development as part of the project team.',
      technicalChallenges: null,
      results: null,
    },
  },
  {
    id: 'courier-bill-generator',
    name: 'Courier Bill Generator',
    description:
      'A courier billing application built around a real business workflow.',
    technologies: ['Node.js', 'Express.js', 'MongoDB', 'Mongoose'],
    githubUrl: 'https://github.com/Niket224/Courier_Bill_Generator',
    demoUrl: 'https://courier-bill-generator.vercel.app',
    teamLabel: null,
    impactSummary: 'Month-end billing reduced from 2–3 days to under 5 hours.',
    details: {
      problem: 'Manual month-end billing for the business took 2–3 days.',
      solution:
        'A courier billing application that supports invoice generation and billing calculations.',
      applicationFlow:
        'The application handles invoices, GST, fuel-surcharge calculations, and rate-card data.',
      personalContribution:
        'Developed the full-stack billing application for a real business workflow.',
      technicalChallenges:
        'The project notes describe integer-paise arithmetic for precise totals, plus idempotent writes and optimistic concurrency safeguards for invoice updates.',
      results: 'Reduced the month-end billing process from 2–3 days to under 5 hours.',
    },
  },
  {
    id: 'snip',
    name: 'Snip — URL Shortener',
    description:
      'A full-stack URL shortener with custom links and click analytics.',
    technologies: ['React', 'Vite', 'Node.js', 'Express.js', 'MongoDB', 'REST API'],
    githubUrl: 'https://github.com/Niket224/URL-Shortener',
    demoUrl: 'https://urlshortener-sigma-pearl.vercel.app',
    teamLabel: null,
    impactSummary: null,
    details: {
      problem: 'Create short URLs and reliably redirect visitors to their original destinations.',
      solution:
        'A full-stack URL-shortening application with custom short codes, durable storage, click analytics, and 302 redirects.',
      applicationFlow:
        'The REST API creates short URLs. Visiting a short code redirects to its destination, while click analytics track lifetime totals and a seven-day summary.',
      personalContribution:
        'The repository README attributes a property-based testing fix for the 404 issues to Niket.',
      technicalChallenges:
        'The repository README identifies non-durable storage and routing mismatches as the cause of 404s, and describes using property-based testing to verify the fix.',
      results:
        'No production performance or user-impact figures are claimed in the repository notes.',
    },
  },
] as const satisfies readonly PortfolioProject[]
