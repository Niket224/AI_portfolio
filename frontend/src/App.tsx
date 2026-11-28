import { PageFrame } from './components/layout/PageFrame'
import { profile } from './data/profile'
import { useTheme } from './hooks/useTheme'
import { HeroSection } from './sections/HeroSection'
import { AskMyAISection } from './features/chat/AskMyAISection'
import { ProjectsSection } from './sections/ProjectsSection'
import { SkillsSection } from './sections/SkillsSection'
import { EducationSection } from './sections/EducationSection'
import { AchievementsSection } from './sections/AchievementsSection'
import { ContactSection } from './sections/ContactSection'

function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <PageFrame
      name={profile.name}
      onToggleTheme={toggleTheme}
      theme={theme}
    >
      <AskMyAISection />
      <HeroSection profile={profile} />
      <SkillsSection />
      <ProjectsSection />
      <EducationSection />
      <AchievementsSection />
      <ContactSection />
    </PageFrame>
  )
}

export default App
