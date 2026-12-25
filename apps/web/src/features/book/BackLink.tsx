import { cx, Icon } from '@tropa/ui'
import styles from './Book.module.css'
import type { linkTo } from './links.ts'

interface BackLinkProps extends ReturnType<typeof linkTo> {
  className?: string | undefined
  children: string
}
export function BackLink({ className, children, ...link }: BackLinkProps) {
  return (
    <a className={cx(styles['back'], className)} {...link}>
      <Icon name="stepBack" />
      <span>{children}</span>
    </a>
  )
}
