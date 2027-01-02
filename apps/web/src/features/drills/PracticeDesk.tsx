// Поле «Практики»: земля района, как у других разделов. На нём лежит и список, и разложенный сборник.
import type { ReactNode } from 'react'
import styles from './PracticeDesk.module.css'

export const PracticeDesk = ({ children }: { children: ReactNode }) => (
  <div className={styles['desk']}>{children}</div>
)
