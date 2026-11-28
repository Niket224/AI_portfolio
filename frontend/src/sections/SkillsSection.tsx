import { skillCategories } from '../data/skills'
import { SectionHeading } from '../components/sections/SectionHeading'

export function SkillsSection() {
  return (
    <section
      aria-labelledby="skills-title"
      className="border-t border-border bg-surface/40 px-5 py-20 sm:px-8 sm:py-24"
      id="skills"
    >
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeading
          description="A practical toolkit used across my software and AI projects."
          id="skills-title"
          title="Skills"
        />

        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:mt-11 xl:grid-cols-3">
          {skillCategories.map((category) => (
            <article
              aria-labelledby={`skill-category-${category.id}`}
              className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
              key={category.id}
            >
              <h3
                className="text-base font-semibold tracking-tight text-foreground"
                id={`skill-category-${category.id}`}
              >
                {category.title}
              </h3>
              <ul
                aria-labelledby={`skill-category-${category.id}`}
                className="mt-4 flex flex-wrap gap-2"
              >
                {category.skills.map((skill) => (
                  <li
                    className="rounded-full border border-border px-3 py-1.5 text-sm text-muted"
                    key={skill}
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
