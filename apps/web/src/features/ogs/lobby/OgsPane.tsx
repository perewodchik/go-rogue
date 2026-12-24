// Вкладка «OGS и записи»: быстрая партия или вход, живые партии и записи.
import { type ReactNode, useEffect } from 'react'
import { hold } from '../core/link.ts'
import { useOgs } from '../core/session.ts'
import { LiveNow } from './LiveNow.tsx'
import { LoginCard } from './LoginCard.tsx'
import styles from './OgsPane.module.css'
import { QuickGame } from './QuickGame.tsx'

/** records: карточка записей SGF, её даёт другой экран. */
export function OgsPane({ records }: { records: ReactNode }) {
  const isLogged = useOgs((state) => state.isLogged)
  useEffect(hold, [])
  return (
    <div className={styles['pane']}>
      {isLogged ? <QuickGame /> : <LoginCard />}
      <LiveNow />
      <div className={styles['records']}>{records}</div>
    </div>
  )
}
