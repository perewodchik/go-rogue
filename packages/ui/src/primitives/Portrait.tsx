import type { CSSProperties } from 'react'
import { cx } from '../cx.ts'
import styles from './Portrait.module.css'

export interface Face {
  /** Цвет круга за лицом. */
  color: string
  /** Адрес рисунка. */
  image: string
}

/** Лицо в круге. Имя пишут рядом, поэтому сам рисунок для диктора не существует. */
export function Portrait({ color, image, className }: Face & { className?: string }) {
  const style = { '--face-color': color, '--face': `url("${image}")` } as CSSProperties
  return <i className={cx(styles['portrait'], className)} style={style} />
}
