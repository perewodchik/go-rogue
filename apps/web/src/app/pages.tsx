// Какому адресу какой экран.
import type { ReactNode } from 'react'
import { DrillsScreen } from '../features/drills/index.ts'
import { PlayScreen } from '../features/play/index.ts'
import { TrailScreen } from '../features/trail/index.ts'
import type { Route, ScreenName } from '../nav/index.ts'

/** Остальные экраны появятся на этапах 7 и 8. */
const later = () => null

const PAGES: { [Name in ScreenName]: (route: Extract<Route, { screen: Name }>) => ReactNode } = {
  trail: ({ district }) => <TrailScreen district={district} />,
  book: later,
  drills: () => <DrillsScreen />,
  play: ({ section }) => <PlayScreen section={section} friend={null} live={null} />,
  studio: later,
  account: later,
}
export const showPage = (route: Route): ReactNode =>
  (PAGES[route.screen] as (route: Route) => ReactNode)(route)
