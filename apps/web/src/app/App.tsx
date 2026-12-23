import { useI18n } from '@tropa/i18n'
import { usePlace } from '../nav/index.ts'
import { ActivityScreen } from './activities.tsx'
import { FirstPage } from './FirstPage.tsx'
import { useAppTheme } from './theme.ts'

/** Страница и занятие поверх неё. Пока человек занимается, страница ждёт под ним. */
export function App() {
  useAppTheme()
  const { lang } = useI18n()
  const { activity, visit, sitting } = usePlace()
  return (
    <>
      <div inert={!!activity}>
        <FirstPage key={`${visit} ${lang}`} />
      </div>
      {activity && <ActivityScreen key={sitting} activity={activity} />}
    </>
  )
}
