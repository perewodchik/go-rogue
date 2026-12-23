import type { HTMLAttributes } from 'react'
import { cx } from '../cx.ts'
import styles from './Banner.module.css'

export interface BannerProps extends HTMLAttributes<HTMLElement> {
  /** Внутри другой карточки. */
  small?: boolean
}

/** Главное сейчас: полоса ткани с одной кнопкой. */
export function Banner({ small, className, ...rest }: BannerProps) {
  return <section className={cx(styles['banner'], small && styles['small'], className)} {...rest} />
}
