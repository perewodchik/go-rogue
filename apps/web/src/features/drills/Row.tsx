import type { ReactNode } from 'react'
import styles from './Row.module.css'

interface RowProps {
  title: string
  /** Под названием: сколько решено или когда откроется. */
  about?: ReactNode
  children: ReactNode
}
/** Полка страницы: слева о чём она, справа одинаковые плитки. На телефоне одно под другим. */
export const Row = ({ title, about, children }: RowProps) => (
  <section className={styles['row']}>
    <header>
      <h3>{title}</h3>
      {about}
    </header>
    <div>{children}</div>
  </section>
)
