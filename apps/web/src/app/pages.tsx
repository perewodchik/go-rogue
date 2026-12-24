// Какому адресу какой экран.
import { lazy, type ReactNode } from 'react'
import { AccountScreen } from '../features/account/index.ts'
import { BookScreen } from '../features/book/index.ts'
import { DrillsScreen } from '../features/drills/index.ts'
import { openFeedback } from '../features/feedback/index.ts'
import { FriendPane } from '../features/friend/index.ts'
import { OgsPane } from '../features/ogs/index.ts'
import { PlayScreen } from '../features/play/index.ts'
import { SgfCard } from '../features/records/index.ts'
import { SkillsAdvice, SkillsBrief, SkillsScreen } from '../features/skills/index.ts'
import { StudioScreen } from '../features/studio/index.ts'
import { TrailScreen } from '../features/trail/index.ts'
import type { Route, ScreenName } from '../nav/index.ts'

const BotsScreen = lazy(() => import('../features/bots/index.ts'))

const PAGES: { [Name in ScreenName]: (route: Extract<Route, { screen: Name }>) => ReactNode } = {
  trail: ({ district }) => <TrailScreen district={district} />,
  book: ({ place }) => <BookScreen place={place} />,
  drills: () => <DrillsScreen />,
  play: ({ section }) => (
    <PlayScreen
      section={section}
      friend={<FriendPane />}
      live={<OgsPane records={<SgfCard />} />}
      bots={<BotsScreen />}
    />
  ),
  studio: () => <StudioScreen />,
  account: ({ tab, kind }) => (
    <AccountScreen
      tab={tab}
      kind={kind}
      skills={<SkillsScreen />}
      advice={<SkillsAdvice />}
      brief={<SkillsBrief />}
      onNote={openFeedback}
    />
  ),
}
export const showPage = (route: Route): ReactNode =>
  (PAGES[route.screen] as (route: Route) => ReactNode)(route)
