// Мелкие кнопки панели. В дизайн-систему не входят: игрок их не видит.
import { cx } from '@tropa/ui'
import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from 'react'
import styles from './parts.module.css'

/** После « · » в заголовке стоит счёт: он встаёт под именем раздела. */
export function Group({ title, side, children }: { title: string; side?: ReactNode; children: ReactNode }) {
  const [name, count] = title.split(' · ')
  return (
    <section className={styles['group']}>
      <header>
        <h3>
          {name} {count && <small>{count}</small>}
        </h3>
        {side}
      </header>
      {children}
    </section>
  )
}
export const Row = ({ children }: { children: ReactNode }) => <div className={styles['row']}>{children}</div>
export const Soft = ({ children }: { children: ReactNode }) => <p className={styles['soft']}>{children}</p>

interface ActProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  main?: boolean
}
export const Act = ({ main, className, ...rest }: ActProps) => (
  <button type="button" className={cx(styles['act'], main && styles['main'], className)} {...rest} />
)

export function Flag({ on, onChange, children }: FlagProps) {
  return (
    <label className={styles['flag']}>
      <input type="checkbox" checked={on} onChange={({ target }) => onChange(target.checked)} />
      {children}
    </label>
  )
}
interface FlagProps {
  on: boolean
  onChange(on: boolean): void
  children: ReactNode
}

interface PickProps<T> {
  title: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange(value: T): void
}
export function Pick<T extends string | number | null>({ title, options, value, onChange }: PickProps<T>) {
  return (
    <div className={styles['pick']} role="group" aria-label={title}>
      <span>{title}</span>
      <div>
        {options.map(([own, text]) => (
          <Act key={String(own)} aria-pressed={own === value} onClick={() => onChange(own)}>
            {text}
          </Act>
        ))}
      </div>
    </div>
  )
}

/** Панель сама заглядывает в партию несколько раз в секунду: игра о панели не знает и ничего ей не шлёт. */
export function useBeat(ms = 200): void {
  const [, beat] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => beat((count) => count + 1), ms)
    return () => clearInterval(timer)
  }, [ms])
}
