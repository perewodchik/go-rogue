import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { lazy, Suspense } from 'react'
import { Feedback } from '../features/feedback/index.ts'
import { usePlace } from '../nav/index.ts'
import { isDebug } from '../platform/index.ts'
import { ActivityScreen } from './activities.tsx'
import { Menu, sectionName } from './Menu.tsx'
import { showPage } from './pages.tsx'
import { useAppTheme } from './theme.ts'
import styles from './PageFrame.module.css'

const DebugPanel = isDebug() ? lazy(() => import('../features/debug/index.ts')) : null

/** Меню, страница и занятие поверх неё. Пока человек занимается, страница ждёт под ним. */
export function App() {
  useAppTheme()
  const { lang } = useI18n()
  const { route, activity, visit, sitting } = usePlace()
  return (
    <>
      <Menu hidden={!!activity} />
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
      {DebugPanel && (
        <Suspense>
          <DebugPanel />
        </Suspense>
      )}
    </>
  )
}
