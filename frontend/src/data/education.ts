import type { EducationRecord } from '../types/portfolioSections'

export const education = [
  {
    degree: 'B.Tech in Computer Science and Engineering',
    institution: 'Indian Institute of Information Technology (IIIT) Agartala',
    studyPeriod: '2023–2027',
    resultLabel: 'CGPA',
    result: '7.61/10',
  },
  {
    degree: 'Class XII — Senior Secondary',
    institution: 'Gyan Niketan School, Patna',
    studyPeriod: '2020–2022',
    resultLabel: 'Percentage',
    result: '81.6%',
  },
  {
    degree: 'Class X — Secondary',
    institution: 'Gyan Niketan School, Patna',
    studyPeriod: '2019–2020',
    resultLabel: 'Percentage',
    result: '92.6%',
  },
] as const satisfies readonly EducationRecord[]
