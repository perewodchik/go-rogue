import { Icon } from '@tropa/ui'
import type { toCourse } from './links.ts'
import styles from './course.module.css'

/** Дорога назад над заголовком страницы. */
export const Back = ({ to, label }: { to: ReturnType<typeof toCourse>; label: string }) => (
  <a className={styles['back']} {...to}>
    <Icon name="stepBack" />
    {label}
  </a>
)
