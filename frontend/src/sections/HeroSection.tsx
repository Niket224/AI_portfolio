import { GraduationCap } from 'lucide-react'
import type { PortfolioProfile } from '../types/profile'
import { HeroActions } from '../components/sections/HeroActions'

interface HeroSectionProps {
  profile: PortfolioProfile
}

export function HeroSection({ profile }: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-16 sm:px-8 sm:py-24 lg:py-28"
      id="home"
    >
      <div className="w-full max-w-4xl">
        <h2
          className="text-5xl font-semibold leading-[1.02] tracking-[-0.055em] text-foreground sm:text-7xl"
          id="hero-title"
        >
          {profile.name}
        </h2>

        <p className="mt-6 max-w-4xl text-3xl font-medium leading-tight tracking-[-0.04em] text-foreground sm:mt-8 sm:text-5xl sm:leading-[1.12]">
          {profile.headline}
        </p>

        <p
          className="mt-6 max-w-2xl text-base leading-7 text-muted sm:mt-7 sm:text-lg sm:leading-8"
          id="about"
        >
          {profile.introduction}
        </p>

        <div className="mt-7 flex items-start gap-3 text-sm leading-6 text-muted sm:mt-8 sm:text-base">
          <GraduationCap
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-foreground"
            size={19}
            strokeWidth={1.7}
          />
          <p>
            {profile.degree} <span aria-hidden="true">·</span> {profile.college}{' '}
            <span aria-hidden="true">·</span> Class of {profile.graduationYear}
          </p>
        </div>

        <div className="mt-7 sm:mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Areas of interest
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-sm text-foreground sm:text-base">
            {profile.careerInterests.map((interest, index) => (
              <li className="flex items-center gap-3" key={interest}>
                {index > 0 ? (
                  <span aria-hidden="true" className="size-1 rounded-full bg-muted" />
                ) : null}
                {interest}
              </li>
            ))}
          </ul>
        </div>

        <HeroActions links={profile.links} />
      </div>
    </section>
  )
}
