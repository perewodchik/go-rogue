import type { ReactNode } from 'react'
import styles from './Keys.module.css'

/** Кнопки партии. Правая нижняя клетка на телефоне пустая: там «Замечание». */
export function Keys({ hasMain, children }: { hasMain?: boolean; children: ReactNode }) {
  return <div className={`${styles['keys']} ${hasMain ? styles['main'] : ''}`}>{children}</div>
}
