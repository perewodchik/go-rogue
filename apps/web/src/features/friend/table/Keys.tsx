import type { ReactNode } from 'react'
import styles from './Keys.module.css'

/** Кнопки партии. */
export function Keys({ hasMain, children }: { hasMain?: boolean; children: ReactNode }) {
  return <div className={`${styles['keys']} ${hasMain ? styles['main'] : ''}`}>{children}</div>
}
