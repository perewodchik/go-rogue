import { useI18n } from '@tropa/i18n'
import { useAccount } from '../../../model/index.ts'
import styles from './FriendPane.module.css'
import { NoServer } from './NoServer.tsx'

/** Вместо партии с другом, пока сервера нет: его ещё ждём или его не запустили. */
export function FriendPane() {
  const { t } = useI18n()
  const server = useAccount((account) => account.server)
  if (server === 'off') return <NoServer />
  return (
    <div className={styles['pane']}>
      <section className={styles['card']}>
        <p className={styles['soft']}>{t('Подключаемся…')}</p>
      </section>
    </div>
  )
}
