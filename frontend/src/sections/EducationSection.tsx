import { education } from '../data/education'
import { SectionHeading } from '../components/sections/SectionHeading'

export function EducationSection() {
  return (
    <section
      aria-labelledby="education-title"
      className="border-t border-border px-5 py-16 sm:px-8 sm:py-20"
      id="education"
    >
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeading id="education-title" title="Education" />

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:mt-10 xl:grid-cols-3">
          {education.map((record) => (
            <article
              aria-labelledby={`education-${record.resultLabel}-${record.studyPeriod}`}
              className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
              key={record.degree}
            >
              <h3
                className="text-base font-semibold leading-6 tracking-tight text-foreground sm:text-lg"
                id={`education-${record.resultLabel}-${record.studyPeriod}`}
              >
                {record.degree}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
                {record.institution}
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Duration
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">
                    {record.studyPeriod}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    {record.resultLabel}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">
                    {record.result}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
