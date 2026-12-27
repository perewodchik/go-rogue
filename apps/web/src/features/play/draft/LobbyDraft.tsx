// Новая главная страница «Партии»: что продолжить, с кем играть и на каких условиях.
import { cx, Icon, type IconName } from '@tropa/ui'
import type { ReactNode } from 'react'
import { useAccount } from '../../../model/index.ts'
import { go, turnTo } from '../../../nav/index.ts'
import { BotGame } from './BotGame.tsx'
import { Continue } from './Continue.tsx'
import { FriendGame } from './FriendGame.tsx'
import styles from './LobbyDraft.module.css'

type Mode = 'bots' | 'friend' | 'ogs' | 'fox'
const MODES: { id: Mode; icon: IconName; name: string; about: string }[] = [
  { id: 'bots', icon: 'stones', name: 'Соперники', about: 'С тропы, под вашу силу' },
  { id: 'friend', icon: 'link', name: 'С другом', about: 'По ссылке, без аккаунта' },
  { id: 'ogs', icon: 'match', name: 'OGS', about: 'Живые люди и боты' },
  { id: 'fox', icon: 'external', name: 'Fox', about: 'Большой сервер Азии' },
]

export interface LobbyDraftProps {
  page?: string
  /** Что показать вместо партии с другом, когда сервера нет. */
  noServer: ReactNode
  ogs: ReactNode
  fox: ReactNode
}
export default function LobbyDraft({ page, noServer, ogs, fox }: LobbyDraftProps) {
  const mode = MODES.find(({ id }) => id === page)?.id ?? 'bots'
  const server = useAccount((account) => account.server)
  const panes: Record<Mode, ReactNode> = {
    bots: <BotGame />,
    friend: server === 'on' ? <FriendGame /> : noServer,
    ogs,
    fox,
  }
  return (
    <div className={styles['lobby']}>
      <header className={styles['head']}>
        <h1>Партия</h1>
        <button type="button" onClick={() => go({ screen: 'account', tab: 'games' })}>
          <Icon name="replay" />
          Сыгранные
        </button>
      </header>
      <Continue hasServer={server === 'on'} />
      <Modes mode={mode} />
      <div className={cx(styles['pane'], (mode === 'ogs' || mode === 'fox') && styles['outside'])}>
        {panes[mode]}
      </div>
    </div>
  )
}

const Modes = ({ mode }: { mode: Mode }) => (
  <div className={styles['modes']} role="tablist" aria-label="С кем играть">
    {MODES.map(({ id, icon, name, about }) => (
      <button
        key={id}
        type="button"
        role="tab"
        aria-selected={id === mode}
        onClick={() => id !== mode && turnTo({ screen: 'dev', tool: 'play', page: id })}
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
