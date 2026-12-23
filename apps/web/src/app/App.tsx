import { useI18n } from '@tropa/i18n'
import { usePlace } from '../nav/index.ts'
import { ActivityScreen } from './activities.tsx'
import { showPage } from './pages.tsx'
import { useAppTheme } from './theme.ts'
import styles from './PageFrame.module.css'

/** Страница и занятие поверх неё. Пока человек занимается, страница ждёт под ним. */
export function App() {
  useAppTheme()
  const { lang } = useI18n()
  const { route, activity, visit, sitting } = usePlace()
  return (
    <>
      <main key={`${visit} ${lang}`} className={styles['frame']} inert={!!activity}>
        {showPage(route)}
      </main>
      {activity && <ActivityScreen key={sitting} activity={activity} />}
    </>
  )
}
