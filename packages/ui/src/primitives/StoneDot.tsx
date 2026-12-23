import { cx } from '../cx.ts'
import styles from './StoneDot.module.css'

const TONES = { B: 'black', W: 'white', accent: 'accent' } as const

/** Цвет камня в строке текста. */
export function StoneDot({ color, className }: { color: keyof typeof TONES; className?: string }) {
  return <i className={cx(styles['stone'], styles[TONES[color]], className)} />
}
