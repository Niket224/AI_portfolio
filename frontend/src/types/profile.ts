export interface PortfolioProfile {
  name: string
  headline: string
  introduction: string
  degree: string
  college: string
  graduationYear: number
  careerInterests: readonly string[]
  links: {
    resumeUrl: string | null
    email: string | null
    githubUrl: string
    linkedInUrl: string
  }
}
