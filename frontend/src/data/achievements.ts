import type { Achievement } from '../types/portfolioSections'

export const achievements = [
  {
    id: 'sih-2024',
    title: 'Smart India Hackathon (SIH) 2024',
    description: 'Smart Appliance problem statement selected at the campus level.',
  },
  {
    id: 'flipkart-grid-6',
    title: 'Flipkart GRiD 6.0',
    description: 'Qualified Level 1.',
  },
  {
    id: 'algoscholar',
    title: 'AlgoScholar',
    description:
      'Ranked in the top 20% among 20,000+ participants, later reaching the top 5%.',
  },
] as const satisfies readonly Achievement[]
