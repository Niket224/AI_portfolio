export interface SkillCategory {
  id: string
  title: string
  skills: readonly string[]
}

export interface EducationRecord {
  degree: string
  institution: string
  studyPeriod: string
  resultLabel: 'CGPA' | 'Percentage'
  result: string
}

export interface Achievement {
  id: string
  title: string
  description: string
}

export interface ContactLink {
  id: 'email' | 'linkedin' | 'github'
  label: string
  href: string
  value: string
  kind: 'email' | 'external'
}
