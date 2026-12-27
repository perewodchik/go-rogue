import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { rankText } from '../../../model/index.ts'
import { logout, useOgs } from '../core/session.ts'
import styles from './Account.module.css'

/** Кто вошёл, есть ли связь и кнопка «Выйти». */
export function Account() {
  const { t } = useI18n()
  const { status, user } = useOgs()
  return (
    <p className={styles['account']}>
      <i className={cx(styles['lamp'], styles[status])} />
      <b>{user?.name || 'OGS'}</b>
      <span>{rankText(user?.rank)}</span>
      <button type="button" onClick={logout}>
        {t('Выйти')}
      </button>
    </p>
  )
}
