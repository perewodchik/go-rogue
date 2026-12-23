// Какому адресу какой экран.
import type { ReactNode } from 'react'
import { DrillsScreen } from '../features/drills/index.ts'
import type { Route, ScreenName } from '../nav/index.ts'
import { FirstPage } from './FirstPage.tsx'

/** Остальные экраны появятся на этапах 5–8. */
const later = () => <FirstPage />

const PAGES: { [Name in ScreenName]: (route: Extract<Route, { screen: Name }>) => ReactNode } = {
  trail: later,
  book: later,
  drills: () => <DrillsScreen />,
  play: later,
  studio: later,
  account: later,
}
export const showPage = (route: Route): ReactNode =>
  (PAGES[route.screen] as (route: Route) => ReactNode)(route)
