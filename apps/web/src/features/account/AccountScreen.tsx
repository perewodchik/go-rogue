// Аккаунт: обзор, партии, навыки, мастерская и настройки. У входа и регистрации своя страница без вкладок.
import { useI18n } from '@tropa/i18n'
import { cx, Page, Tabs } from '@tropa/ui'
import type { ReactNode } from 'react'
import { type AccountTab, type Route, turnTo } from '../../nav/index.ts'
import styles from './AccountScreen.module.css'
import { EntryPage } from './entry/EntryPage.tsx'
import { GamesLog } from './games/GamesLog.tsx'
import { Home } from './home/Home.tsx'
import { SettingsPage } from './settings/SettingsPage.tsx'

type AccountRoute = Extract<Route, { screen: 'account' }>
type Section = 'home' | Exclude<AccountTab, 'login' | 'join'>
export interface AccountScreenProps {
  tab: AccountRoute['tab']
  /** Какие партии показать на вкладке «Партии». */
  kind: AccountRoute['kind']
  /** Навыки рисует другой экран: целиком, один совет и коротко для обзора. */
  skills: ReactNode
  advice: ReactNode
  brief: ReactNode
  /** Мастерская: чем играют. */
  studio: ReactNode
  /** Открыть файл записи: строка под списком партий. */
  sgf: ReactNode
  /** Инструменты хозяина сайта, на обзоре. */
  tools: ReactNode
  /** Открыть форму замечания. */
  onNote(): void
}

export function AccountScreen(props: AccountScreenProps) {
  const { tab, kind, skills, advice, brief, studio, sgf, tools, onNote } = props
  const { t } = useI18n()
  if (tab === 'login' || tab === 'join')
    return (
      <Page className={styles['account']}>
        <EntryPage isNew={tab === 'join'} />
      </Page>
    )
  const active: Section = tab ?? 'home'
  const change = (next: Section) => {
    turnTo({ screen: 'account', ...(next !== 'home' && { tab: next }) })
    document.querySelector('main')!.scrollTop = 0
  }
  return (
    <Page className={cx(styles['account'], styles['split'])}>
      <Tabs
        className={styles['tabs']}
        label={t('Аккаунт')}
        tabs={[
          { id: 'home', label: t('Обзор') },
          { id: 'games', label: t('Партии') },
          { id: 'skills', label: t('Навыки') },
          { id: 'studio', label: t('Мастерская') },
          { id: 'settings', label: t('Настройки') },
        ]}
        active={active}
        onChange={change}
      />
      <div>
        {active === 'home' && <Home advice={advice} skills={brief} tools={tools} />}
        {active === 'games' && <GamesLog kind={kind} sgf={sgf} />}
        {active === 'skills' && skills}
        {active === 'studio' && studio}
        {active === 'settings' && <SettingsPage onNote={onNote} />}
      </div>
    </Page>
  )
}
