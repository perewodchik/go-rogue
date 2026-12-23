import type { HTMLAttributes } from 'react'
import { cx } from '../cx.ts'
import styles from './Page.module.css'

/** Середина страницы с полями. Ширину можно задать с места: --page. */
export function Page({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(styles['page'], className)} {...rest} />
}
