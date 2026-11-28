import { ArrowUpRight, Code2, ExternalLink } from 'lucide-react'
import { ProjectDetails } from './ProjectDetails'
import type { PortfolioProject } from '../../types/project'

interface ProjectCardProps {
  project: PortfolioProject
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-xl font-semibold tracking-tight text-foreground">
          {project.name}
        </h3>
        {project.teamLabel ? (
          <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs text-muted">
            {project.teamLabel}
          </span>
        ) : null}
      </div>

      <p className="mt-3 min-h-14 text-sm leading-6 text-muted">
        {project.description}
      </p>

      <ul aria-label={`${project.name} technologies`} className="mt-5 flex flex-wrap gap-2">
        {project.technologies.map((technology) => (
          <li
            className="rounded-full border border-border px-2.5 py-1 text-xs text-muted"
            key={technology}
          >
            {technology}
          </li>
        ))}
      </ul>

      {project.impactSummary ? (
        <p className="mt-5 border-l-2 border-accent pl-3 text-sm leading-6 text-foreground">
          {project.impactSummary}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <a
          className="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-foreground transition-colors hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          href={project.githubUrl}
          rel="noreferrer noopener"
          target="_blank"
        >
          <Code2 aria-hidden="true" size={16} strokeWidth={1.8} />
          GitHub
          <ArrowUpRight aria-hidden="true" size={13} strokeWidth={1.8} />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        {project.demoUrl ? (
          <a
            className="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-foreground transition-colors hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            href={project.demoUrl}
            rel="noreferrer noopener"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" size={15} strokeWidth={1.8} />
            Live Demo
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </div>

      <ProjectDetails project={project} />
    </article>
  )
}
