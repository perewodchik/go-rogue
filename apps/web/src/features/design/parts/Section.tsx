import { Card, cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import { Copy } from './Copy.tsx'
import styles from './Section.module.css'

interface SectionProps {
  name: string
  about?: ReactNode
  /** Справа от заголовка: переключатель образцов. */
  side?: ReactNode
  children: ReactNode
}

/** Лист каталога: одна тема и её образцы. */
export function Section({ name, about, side, children }: SectionProps) {
  return (
    <Card className={styles['section']} aria-label={name}>
      <header>
        <div>
          <h2>{name}</h2>
          {about && <p>{about}</p>}
        </div>
        {side}
      </header>
      {children}
    </Card>
  )
}

interface SampleProps {
  /** Имя компонента: нажим копирует готовый тег. */
  name: string
  /** Когда его брать. */
  when: ReactNode
  /** Во всю ширину листа. */
  wide?: boolean
  children: ReactNode
}

/** Один компонент: имя для кода, когда его брать и живой вид. */
export function Sample({ name, when, wide, children }: SampleProps) {
  return (
    <article className={cx(styles['sample'], wide && styles['wide'])}>
      <Copy text={`<${name} />`}>
        <h3>{name}</h3>
      </Copy>
      <p>{when}</p>
      <div>{children}</div>
    </article>
  )
}

/** Образцы компонентов в несколько столбцов. */
export const Samples = ({ children }: { children: ReactNode }) => (
  <div className={styles['samples']}>{children}</div>
)

interface RuleProps {
  good: ReactNode
  bad: ReactNode
  /** Подписи: почему так и почему не так. */
  children: [string, string]
}

/** Как надо и как не надо, рядом. */
export function Rule({ good, bad, children }: RuleProps) {
  return (
    <div className={styles['rule']}>
      <figure>
        <div>{good}</div>
        <figcaption className={styles['good']}>{children[0]}</figcaption>
      </figure>
      <figure>
        <div>{bad}</div>
        <figcaption className={styles['bad']}>{children[1]}</figcaption>
      </figure>
    </div>
  )
}
