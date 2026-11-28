import { achievements } from '../data/achievements'
import { SectionHeading } from '../components/sections/SectionHeading'

export function AchievementsSection() {
  return (
    <section
      aria-labelledby="achievements-title"
      className="border-t border-border bg-surface/40 px-5 py-20 sm:px-8 sm:py-24"
      id="achievements"
    >
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeading id="achievements-title" title="Achievements" />

        <ul className="mt-8 divide-y divide-border border-y border-border sm:mt-10">
          {achievements.map((achievement) => (
            <li className="grid gap-1 py-5 sm:grid-cols-[16rem_1fr] sm:gap-8" key={achievement.id}>
              <h3 className="text-sm font-semibold text-foreground sm:text-base">
                {achievement.title}
              </h3>
              <p className="text-sm leading-6 text-muted sm:text-base">
                {achievement.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
