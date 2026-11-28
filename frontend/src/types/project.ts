export interface ProjectDetails {
  problem: string | null
  solution: string | null
  applicationFlow: string | null
  personalContribution: string | null
  technicalChallenges: string | null
  results: string | null
}

export interface PortfolioProject {
  id: string
  name: string
  description: string
  technologies: readonly string[]
  githubUrl: string
  demoUrl: string | null
  teamLabel: string | null
  impactSummary: string | null
  details: ProjectDetails
}
