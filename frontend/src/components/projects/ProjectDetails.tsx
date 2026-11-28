import { ChevronDown } from 'lucide-react'
import type { PortfolioProject, ProjectDetails as ProjectDetailsData } from '../../types/project'

interface ProjectDetailsProps {
  project: PortfolioProject
}

const detailRows: ReadonlyArray<{ key: keyof ProjectDetailsData; label: string }> = [
  { key: 'problem', label: 'Problem statement' },
  { key: 'solution', label: 'Solution' },
  { key: 'applicationFlow', label: 'How the application works' },
  { key: 'personalContribution', label: 'My individual contribution' },
  { key: 'technicalChallenges', label: 'Technical challenges and solutions' },
  { key: 'results', label: 'Results and impact' },
]

const confirmationMessage =
  'Not provided in the current project notes — confirm before publishing.'

export function ProjectDetails({ project }: ProjectDetailsProps) {
  return (
    <details className="group mt-auto border-t border-border pt-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        <span className="group-open:hidden">View Details</span>
        <span className="hidden group-open:inline">Hide Details</span>
        <ChevronDown
          aria-hidden="true"
          className="shrink-0 transition-transform group-open:rotate-180"
          size={17}
          strokeWidth={1.8}
        />
      </summary>

      <div className="pt-5">
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          Project deep dive
        </h4>
        <p className="mt-3 text-sm leading-6 text-muted">{project.description}</p>

        <div className="mt-5">
          <h5 className="text-sm font-medium text-foreground">Technology stack</h5>
          <ul className="mt-2 flex flex-wrap gap-2">
            {project.technologies.map((technology) => (
              <li
                className="rounded-full border border-border px-2.5 py-1 text-xs text-muted"
                key={technology}
              >
                {technology}
              </li>
            ))}
          </ul>
        </div>

        <dl className="mt-5 divide-y divide-border border-y border-border">
          {detailRows.map(({ key, label }) => {
            const value = project.details[key]

            return (
              <div className="py-3" key={key}>
                <dt className="text-xs font-semibold text-foreground">{label}</dt>
                <dd
                  className={`mt-1.5 text-sm leading-6 ${value ? 'text-muted' : 'text-muted italic'}`}
                >
                  {value ?? confirmationMessage}
                </dd>
              </div>
            )
          })}
        </dl>
      </div>
    </details>
  )
}
