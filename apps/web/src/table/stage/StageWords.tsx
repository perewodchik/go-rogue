import type { ReactNode } from 'react'
import styles from './Panel.module.css'

/** Итог партии: заголовок, чем кончилось и что под этим. */
export const StageWords = ({
  title,
  body,
  children,
}: {
  title: string
  body?: string
  children?: ReactNode
}) => (
  <>
    <h2>{title}</h2>
    {body && <p>{body}</p>}
    {children && <div className={styles['under']}>{children}</div>}
  </>
)
