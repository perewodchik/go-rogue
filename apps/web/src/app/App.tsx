import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { lazy, Suspense } from 'react'
import { Feedback } from '../features/feedback/index.ts'
import { usePlace } from '../nav/index.ts'
import { useDebug } from '../platform/index.ts'
import { ActivityScreen } from './activities.tsx'
import { Menu, sectionName } from './Menu.tsx'
import { showPage } from './pages.tsx'
import { useScreenEdges } from './edges.ts'
import { useAppTheme } from './theme.ts'
import styles from './PageFrame.module.css'

const DebugPanel = lazy(() => import('../features/debug/index.ts'))

/** Меню, страница и занятие поверх неё. Пока человек занимается, страница ждёт под ним. */
export function App() {
  useAppTheme()
  useScreenEdges()
  const { lang } = useI18n()
  const isDebug = useDebug()
  const { route, activity, visit, sitting } = usePlace()
  const inDevMatch = route.screen === 'dev' && route.tool === 'match' && !!route.page
  return (
    <>
      <Menu hidden={!!activity || inDevMatch} />
      <main
        key={`${visit} ${lang}`}
        className={cx(styles['frame'], route.screen === 'trail' && styles['whole'])}
        tabIndex={-1}
        inert={!!activity}
      >
        {showPage(route)}
      </main>
      {activity && <ActivityScreen key={sitting} activity={activity} />}
      <Feedback sectionName={sectionName} />
      {isDebug && (
        <Suspense>
          <DebugPanel />
        </Suspense>
      )}
    </>
  )
}
