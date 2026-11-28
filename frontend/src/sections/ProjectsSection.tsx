import { ProjectCard } from '../components/projects/ProjectCard'
import { projects } from '../data/projects'

export function ProjectsSection() {
  return (
    <section
      aria-labelledby="projects-title"
      className="border-t border-border px-5 py-20 sm:px-8 sm:py-24"
      id="projects"
    >
      <div className="mx-auto w-full max-w-6xl">
        <header className="max-w-2xl">
          <h2
            className="text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl"
            id="projects-title"
          >
            Featured Projects
          </h2>
          <p className="mt-4 text-base leading-7 text-muted sm:text-lg">
            A selection of work across backend systems, AI-assisted collaboration, and practical business software.
          </p>
        </header>

        <div className="mt-9 grid items-start gap-4 md:grid-cols-2 xl:mt-11 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  )
}
