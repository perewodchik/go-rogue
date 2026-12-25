// Вкладка «OGS»: быстрая партия или вход и живые партии.
import { useEffect } from 'react'
import { hold } from '../core/link.ts'
import { useOgs } from '../core/session.ts'
import { LiveNow } from './LiveNow.tsx'
import { LoginCard } from './LoginCard.tsx'
import styles from './OgsPane.module.css'
import { QuickGame } from './QuickGame.tsx'

export function OgsPane() {
  const isLogged = useOgs((state) => state.isLogged)
  useEffect(hold, [])
  return (
    <div className={styles['pane']}>
      {isLogged ? <QuickGame /> : <LoginCard />}
      <LiveNow />
    </div>
  )
}
