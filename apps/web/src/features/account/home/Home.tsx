// Обзор: кто я, прогресс гостя, навыки, подписи, вход, последние партии, настройки.
import { route } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Card } from '@tropa/ui'
import type { ReactNode } from 'react'
import { finishStep, giveAllNotes, startOver, useAccount, useSaved } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { EntryCard } from '../entry/EntryCard.tsx'
import { useHistory } from '../games/use-history.ts'
import { GuestCard } from './GuestCard.tsx'
import styles from './Home.module.css'
import { LastGames } from './LastGames.tsx'
import { SettingsCard } from './SettingsCard.tsx'
import { Signs } from './Signs.tsx'
import { WhoCard } from './WhoCard.tsx'

export interface HomeProps {
  /** Пришли по ссылке «войти». */
  toLogin: boolean
  /** Навыки коротко: их рисует другой экран. */
  skills: ReactNode
}
export function Home({ toLogin, skills }: HomeProps) {
  const { t } = useI18n()
  const login = useAccount((account) => account.user?.login)
  const own = useSaved((state) => state.games.length)
  const history = useHistory()
  const onServer = Object.values(history.counts ?? {}).reduce((sum, count) => sum + count, 0)
  return (
    <>
      <div className={styles['home']}>
        <div className={styles['column']}>
          <WhoCard className={styles['who']} games={Math.max(onServer, own)} />
          <GuestCard className={styles['guest']} onMoved={() => void history.load()} />
          <Card className={styles['skills']}>
            <h2>{t('Навыки')}</h2>
            {skills}
          </Card>
          <Signs className={styles['signs']} />
        </div>
        <div className={styles['column']}>
          {!login && (
            <div className={styles['door']}>
              <EntryCard asked={toLogin} />
            </div>
          )}
          <LastGames className={styles['last']} far={history.items} />
          <SettingsCard key={login} className={styles['settings']} />
        </div>
      </div>
      <Trial />
    </>
  )
}

/** Кнопки прототипа для проверки. */
function Trial() {
  const { t } = useI18n()
  const isIn = useAccount((account) => !!account.user)
  const again = () => {
    startOver('sample', { keepHero: isIn })
    go({ screen: 'trail' })
  }
  const openAll = () => {
    finishStep(...route.map(({ id }) => id))
    giveAllNotes()
    go({ screen: 'trail' })
  }
  return (
    <section className={styles['trial']}>
      <h3>{t('Для проверки')}</h3>
      <p>{t('Кнопки прототипа, в готовом приложении их не будет.')}</p>
      <div>
        <Button onClick={again}>{t('Вернуть пример')}</Button>
        <Button onClick={openAll}>{t('Открыть два района')}</Button>
      </div>
    </section>
  )
}
