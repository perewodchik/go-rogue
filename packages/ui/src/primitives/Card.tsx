import type { HTMLAttributes, Ref } from 'react'
import { cx } from '../cx.ts'
import styles from './Card.module.css'

/** Лист бумаги на фоне района, с толщиной снизу. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }) {
  return <section className={cx(styles['card'], className)} {...rest} />
}
