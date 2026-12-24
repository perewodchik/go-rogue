import { StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './Waiting.module.css'

/** Соперника ещё нет: два камня подпрыгивают по очереди. */
export function Waiting({ children }: { children: ReactNode }) {
  return (
    <div className={styles['waiting']} role="status">
      <StoneDot color="B" className={styles['stone']} />
      <StoneDot color="W" className={`${styles['stone']} ${styles['second']}`} />
      {children}
    </div>
  )
}
