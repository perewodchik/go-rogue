// Аккаунт: обзор, партии и навыки.
import { useI18n } from '@tropa/i18n'
import { Page, Tabs } from '@tropa/ui'
import type { ReactNode } from 'react'
import { type Route, turnTo } from '../../nav/index.ts'
import styles from './AccountScreen.module.css'
import { GamesLog } from './games/GamesLog.tsx'
import { Home } from './home/Home.tsx'

type AccountRoute = Extract<Route, { screen: 'account' }>
type Section = 'home' | 'games' | 'skills'
export interface AccountScreenProps {
  tab: AccountRoute['tab']
  /** Какие партии показать на вкладке «Партии». */
  kind: AccountRoute['kind']
  /** Навыки рисует другой экран: целиком и коротко для обзора. */
  skills: ReactNode
  brief: ReactNode
}

export function AccountScreen({ tab, kind, skills, brief }: AccountScreenProps) {
  const { t } = useI18n()
  const active: Section = tab === 'games' || tab === 'skills' ? tab : 'home'
  const change = (next: Section) => {
    turnTo({ screen: 'account', ...(next !== 'home' && { tab: next }) })
    document.querySelector('main')!.scrollTop = 0
  }
  return (
    <Page className={styles['account']}>
      <Tabs
        className={styles['tabs']}
        label={t('Аккаунт')}
        tabs={[
          { id: 'home', label: t('Обзор') },
          { id: 'games', label: t('Партии') },
          { id: 'skills', label: t('Навыки') },
        ]}
        active={active}
        onChange={change}
      />
      {active === 'home' && <Home toLogin={tab === 'login'} skills={brief} />}
      {active === 'games' && <GamesLog kind={kind} />}
      {active === 'skills' && skills}
    </Page>
  )
}
