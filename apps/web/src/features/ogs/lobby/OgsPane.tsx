// Вкладка «OGS»: быстрая партия или вход и живые партии.
import { type ReactNode, useEffect } from 'react'
import { hold } from '../core/link.ts'
import { useOgs } from '../core/session.ts'
import { LiveNow } from './LiveNow.tsx'
import { LoginCard } from './LoginCard.tsx'
import styles from './OgsPane.module.css'
import { QuickGame } from './QuickGame.tsx'

/** past: карточка законченных партий. Ник вошедшего она подставит сама. */
export function OgsPane({ past }: { past(name: string): ReactNode }) {
  const isLogged = useOgs((state) => state.isLogged)
  const name = useOgs((state) => state.user?.name ?? '')
  useEffect(hold, [])
  return (
    <div className={styles['pane']}>
      {isLogged ? <QuickGame /> : <LoginCard />}
      <LiveNow />
      {past(name)}
    </div>
  )
}
