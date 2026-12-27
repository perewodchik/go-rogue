// Партия: что продолжить, с кем играть и на каких условиях. Стол у всех один и тот же.
import type { PersonId } from '@tropa/content'
import { i18n, useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName, Page } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { getSaved, hasMet, useAccount } from '../../model/index.ts'
import { go, type Route, turnTo } from '../../nav/index.ts'
import { BotGame } from './BotGame.tsx'
import { chooseRival } from './choice.ts'
import { Continue } from './Continue.tsx'
import { FriendGame } from './FriendGame.tsx'
import styles from './PlayScreen.module.css'

type Section = Extract<Route, { screen: 'play' }>['section']
const modes = (): { id: Section; icon: IconName; name: string; about: string }[] => {
  const { t } = i18n.now
  return [
    { id: undefined, icon: 'stones', name: t('Соперники'), about: t('С тропы, под вашу силу') },
    { id: 'friend', icon: 'link', name: t('С другом'), about: t('По ссылке, без аккаунта') },
    { id: 'live', icon: 'match', name: 'OGS', about: t('Живые люди и боты') },
    { id: 'fox', icon: 'external', name: 'Fox', about: t('Большой сервер Азии') },
  ]
}

export interface PlayScreenProps {
  section: Section
  /** Соперник из адреса: зовут сыграть с ним. */
  rival?: PersonId | undefined
  /** Что показать вместо партии с другом, когда сервера нет. */
  noServer: ReactNode
  live: ReactNode
  fox: ReactNode
}
export function PlayScreen({ section, rival, noServer, live, fox }: PlayScreenProps) {
  const { t } = useI18n()
  const server = useAccount((account) => account.server)
  // До первого показа, чтобы прежний соперник не мелькнул.
  const [asked, setAsked] = useState<PersonId>()
  if (rival !== asked) {
    setAsked(rival)
    if (rival && hasMet(getSaved(), rival)) chooseRival(rival)
  }
  const panes = { friend: server === 'on' ? <FriendGame /> : noServer, live, fox }
  return (
    <Page className={styles['lobby']}>
      <header className={styles['head']}>
        <h1>{t('Партия')}</h1>
        <button type="button" onClick={() => go({ screen: 'account', tab: 'games' })}>
          <Icon name="replay" />
          {t('Сыгранные')}
        </button>
      </header>
      <Continue hasServer={server === 'on'} />
      <Modes section={section} />
      <div className={cx(styles['pane'], (section === 'live' || section === 'fox') && styles['outside'])}>
        {section ? panes[section] : <BotGame />}
      </div>
    </Page>
  )
}

const Modes = ({ section }: { section: Section }) => {
  const { t } = useI18n()
  return (
    <div className={styles['modes']} role="tablist" aria-label={t('С кем играть')}>
      {modes().map(({ id, icon, name, about }) => (
        <button
          key={icon}
          type="button"
          role="tab"
          aria-selected={id === section}
          onClick={() => id !== section && turnTo({ screen: 'play', section: id })}
        >
          <Icon name={icon} />
          <span>
            <b>{name}</b>
            <small>{about}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
