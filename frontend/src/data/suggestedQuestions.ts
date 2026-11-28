import type { SuggestedQuestionGroup } from '../types/chat'

export const suggestedQuestionGroups = [
  {
    title: 'Questions recruiters ask',
    questions: [
      'Explain my Courier Bill Generator project.',
      'What was my contribution to IntelliMeet?',
      'What are my strongest technical skills?',
      'Why should we hire you?',
    ],
  },
  {
    title: 'HR questions',
    questions: [
      'Why should we hire Niket?',
      'What are his biggest strengths?',
      'What are his weaknesses?',
      'Where does he see himself in two years?',
    ],
  },
  {
    title: 'Technical questions',
    questions: [
      'What are his strongest technical skills?',
      'Explain his backend development experience.',
      'What is his experience with Generative AI?',
    ],
  },
  {
    title: 'Project questions',
    questions: [
      'Explain the Courier Bill Generator.',
      'What was his contribution to IntelliMeet?',
      'Explain the architecture of Snip.',
    ],
  },
  {
    title: 'Career questions',
    questions: [
      'Which job roles is Niket interested in?',
      'Is he open to backend and full-stack opportunities?',
      'What are his preferred job locations?',
    ],
  },
] as const satisfies readonly SuggestedQuestionGroup[]
