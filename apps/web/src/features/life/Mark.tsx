// Отметка решённой задачи. Решили сами: галочка залита, посмотрели решение: только обведена.
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import styles from './Mark.module.css'
import type { LifeMark } from './sets.ts'

export const Mark = ({ mark }: { mark: LifeMark }) =>
  mark && (
    <i className={cx(styles['mark'], styles[mark])}>
      <Icon name="tick" />
    </i>
  )

export function useMarkText(): (mark: LifeMark) => string {
  const { t } = useI18n()
  return (mark) => (mark === 'clean' ? t('решена') : mark ? t('решение показано') : t('не решена'))
}
