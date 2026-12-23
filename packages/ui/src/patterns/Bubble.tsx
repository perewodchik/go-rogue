import type { ReactNode } from 'react'
import { cx } from '../cx.ts'
import styles from './Bubble.module.css'

export interface BubbleProps {
  /** say говорит персонаж, tip подсказка стола, idle соперник молчит. */
  tone?: 'say' | 'tip' | 'idle'
  className?: string
  role?: 'status'
  children: ReactNode
}

/** Реплика с хвостиком. */
export function Bubble({ tone = 'say', className, role, children }: BubbleProps) {
  return (
    <p className={cx(styles['bubble'], tone !== 'say' && styles[tone], className)} role={role}>
      {children}
    </p>
  )
}
