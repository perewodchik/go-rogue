import type { Color } from '@tropa/go'
import { StoneDot } from '@tropa/ui'
import styles from './StoneOf.module.css'

/** Чьим цветом играют. «?» решит жребий: видны оба камня. */
export function StoneOf({ color }: { color: Color | '?' }) {
  if (color !== '?') return <StoneDot color={color} />
  return (
    <span className={styles['both']}>
      <StoneDot color="B" />
      <StoneDot color="W" />
    </span>
  )
}
