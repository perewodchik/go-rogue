// Какому адресу какой экран.
import type { ReactNode } from 'react'
import { AccountScreen } from '../features/account/index.ts'
import { BookScreen } from '../features/book/index.ts'
import { courseCards, CourseScreen } from '../features/course/index.ts'
import { DevCard, DevScreen } from '../features/dev/index.ts'
import { DrillsScreen, PracticeDesk } from '../features/drills/index.ts'
import { openFeedback } from '../features/feedback/index.ts'
import { FoxPane } from '../features/fox/index.ts'
import { FriendPane } from '../features/friend/index.ts'
import { lifeDecks, LifePage } from '../features/life/index.ts'
import { OgsPane } from '../features/ogs/index.ts'
import { PlayScreen } from '../features/play/index.ts'
import { PastGames, SgfLine } from '../features/records/index.ts'
import { SkillsAdvice, SkillsBrief, SkillsScreen } from '../features/skills/index.ts'
import { StudioScreen } from '../features/studio/index.ts'
import { TrailScreen } from '../features/trail/index.ts'
import type { Route, ScreenName } from '../nav/index.ts'
import { DEV_TOOLS } from './dev-tools.tsx'

const PAGES: { [Name in ScreenName]: (route: Extract<Route, { screen: Name }>) => ReactNode } = {
  trail: ({ district }) => <TrailScreen district={district} />,
  book: ({ place }) => <BookScreen place={place} courses={courseCards} />,
  drills({ course, lesson, life }) {
    if (life)
      return (
        <PracticeDesk>
          <LifePage book={life} />
        </PracticeDesk>
      )
    return course ? <CourseScreen lesson={lesson} /> : <DrillsScreen decks={lifeDecks} />
  },
  play: ({ section, rival }) => (
    <PlayScreen
      section={section}
      rival={rival}
      noServer={<FriendPane />}
      live={
        <OgsPane
          past={(user, account) => (
            <PastGames from="ogs" own={user?.name ?? ''} id={user?.id} account={account} />
          )}
        />
      }
      fox={<FoxPane past={(name, uid) => <PastGames from="fox" own={name} id={uid} />} />}
    />
  ),
  dev: ({ tool, page }) => <DevScreen tools={DEV_TOOLS} tool={tool} page={page} />,
  account: ({ tab, kind }) => (
    <AccountScreen
      tab={tab}
      kind={kind}
      skills={<SkillsScreen />}
      advice={<SkillsAdvice />}
      brief={<SkillsBrief />}
      studio={<StudioScreen />}
      sgf={<SgfLine />}
      tools={<DevCard tools={DEV_TOOLS} />}
      onNote={openFeedback}
    />
  ),
}
export const showPage = (route: Route): ReactNode =>
  (PAGES[route.screen] as (route: Route) => ReactNode)(route)
