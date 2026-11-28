import type { SkillCategory } from '../types/portfolioSections'

export const skillCategories = [
  {
    id: 'programming-languages',
    title: 'Programming Languages',
    skills: ['C++', 'Python', 'JavaScript', 'TypeScript', 'SQL'],
  },
  {
    id: 'backend-development',
    title: 'Backend Development',
    skills: ['Node.js', 'Express.js', 'FastAPI', 'REST APIs', 'gRPC'],
  },
  {
    id: 'frontend-development',
    title: 'Frontend Development',
    skills: ['React', 'Vite', 'Tailwind CSS', 'HTML', 'CSS'],
  },
  {
    id: 'databases',
    title: 'Databases',
    skills: ['MongoDB', 'Mongoose', 'MySQL'],
  },
  {
    id: 'ai-generative-ai',
    title: 'AI / Generative AI',
    skills: [
      'LLM integration',
      'Prompt engineering',
      'Structured outputs',
      'Groq API',
      'OpenAI integrations',
      'Gemini integrations',
      'PDF parsing',
    ],
  },
  {
    id: 'tools-technologies',
    title: 'Tools and Technologies',
    skills: [
      'Git',
      'Docker',
      'Kubernetes',
      'CI/CD',
      'Vercel',
      'Automated testing',
      'WebRTC',
      'Socket.IO',
    ],
  },
] as const satisfies readonly SkillCategory[]
