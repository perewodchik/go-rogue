// Обзор отвечает по порядку: кто я и где на тропе, что делать сейчас, как расту, последние партии.
import { useI18n } from '@tropa/i18n'
import { Button, Card } from '@tropa/ui'
import type { ReactNode } from 'react'
import { useSaved } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { useHistory } from '../games/use-history.ts'
import { GuestCard } from './GuestCard.tsx'
import styles from './Home.module.css'
import { Invite } from './Invite.tsx'
import { LastGames } from './LastGames.tsx'
import { WhoCard } from './WhoCard.tsx'

export interface HomeProps {
  /** Один совет и навыки коротко: их рисует другой экран. */
  advice: ReactNode
  skills: ReactNode
  /** Инструменты хозяина сайта. */
  tools: ReactNode
}
export function Home({ advice, skills, tools }: HomeProps) {
  const { t } = useI18n()
  const own = useSaved((state) => state.games.length)
  const history = useHistory()
  const onServer = Object.values(history.counts ?? {}).reduce((sum, count) => sum + count, 0)
  return (
    <div className={styles['home']}>
      <Invite />
      <WhoCard games={Math.max(onServer, own)} />
      <GuestCard onMoved={() => void history.load()} />
      {tools}
      {advice}
      <div className={styles['pair']}>
        <Card>
          <header className={styles['head']}>
            <h2>{t('Навыки')}</h2>
            <Button onClick={() => go({ screen: 'account', tab: 'skills' })}>{t('Все темы')}</Button>
          </header>
          {skills}
        </Card>
        <LastGames far={history.items} />
      </div>
    </div>
  )
}
