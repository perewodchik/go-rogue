// Поле «Практики»: земля района, как у других разделов. На нём лежит и список, и разложенный сборник.
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './PracticeDesk.module.css'

export const PracticeDesk = ({ wide, children }: { wide?: boolean; children: ReactNode }) => (
  <div className={cx(styles['desk'], wide && styles['wide'])}>{children}</div>
)
