// Какому адресу какой экран.
import { Page } from '@tropa/ui'
import { type ReactNode, Suspense } from 'react'
import { AccountScreen } from '../features/account/index.ts'
import { BookScreen, KnowledgeDraft } from '../features/book/index.ts'
import { courseCards, CourseShelf, CourseScreen } from '../features/course/index.ts'
import { DevCard, DevScreen } from '../features/dev/index.ts'
import { DrillsScreen, PracticeDesk, PracticeDraft } from '../features/drills/index.ts'
import { openFeedback } from '../features/feedback/index.ts'
import { FoxPane } from '../features/fox/index.ts'
import { FriendPane } from '../features/friend/index.ts'
import { LifePartsDraft, lifeDecks, LifePage, LifeShelf } from '../features/life/index.ts'
import { OgsPane } from '../features/ogs/index.ts'
import { PlayScreen } from '../features/play/index.ts'
import { PastGames, SgfLine } from '../features/records/index.ts'
import { SkillsAdvice, SkillsBrief, SkillsScreen } from '../features/skills/index.ts'
import { StudioScreen } from '../features/studio/index.ts'
import { TrailScreen } from '../features/trail/index.ts'
import type { Route, ScreenName } from '../nav/index.ts'
import { DEV_TOOLS } from './dev-tools.tsx'
import { isOnTrial } from './on-trial.tsx'

const PAGES: { [Name in ScreenName]: (route: Extract<Route, { screen: Name }>) => ReactNode } = {
  trail: ({ district }) => <TrailScreen district={district} />,
  book: ({ place }) =>
    place.shelf === 'all' && isOnTrial('knowledge') ? (
      <Page>
        <Suspense>
          <KnowledgeDraft courses={courseCards} />
        </Suspense>
      </Page>
    ) : (
      <BookScreen place={place} />
    ),
  drills({ course, lesson, life }) {
    if (life && isOnTrial('practice'))
      return (
        <Suspense>
          <PracticeDesk isPage>
            <LifePartsDraft book={life} />
          </PracticeDesk>
        </Suspense>
      )
    if (life) return <LifePage book={life} />
    if (course) return <CourseScreen lesson={lesson} />
    if (isOnTrial('practice'))
      return (
        <Suspense>
          <PracticeDraft decks={lifeDecks} isPage />
        </Suspense>
      )
    return (
      <DrillsScreen
        life={[<LifeShelf key="senseis" book="senseis" />, <LifeShelf key="cho" book="cho" />]}
        courses={<CourseShelf />}
      />
    )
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
