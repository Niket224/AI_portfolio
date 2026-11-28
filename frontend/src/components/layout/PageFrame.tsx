import type { PropsWithChildren } from 'react'
import type { Theme } from '../../types/theme'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

interface PageFrameProps extends PropsWithChildren {
  name: string
  theme: Theme
  onToggleTheme: () => void
}

export function PageFrame({ children, name, onToggleTheme, theme }: PageFrameProps) {
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-foreground">
      <SiteHeader name={name} onToggleTheme={onToggleTheme} theme={theme} />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter name={name} />
    </div>
  )
}
