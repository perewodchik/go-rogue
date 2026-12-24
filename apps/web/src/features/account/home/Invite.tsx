import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useAccount } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import styles from './Home.module.css'

/** Первым делом на странице: вход не выполнен, что это значит и две двери. */
export function Invite() {
  const { t } = useI18n()
  const isGuest = useAccount(({ user, server }) => !user && server !== 'asking')
  if (!isGuest) return null
  return (
    <section className={styles['guest']}>
      <div>
        <b>{t('Вы не вошли в аккаунт')}</b>
        <p>{t('Пока прогресс только в этом браузере. С аккаунтом он будет на всех ваших устройствах.')}</p>
      </div>
      <div className={styles['actions']}>
        <Button onClick={() => go({ screen: 'account', tab: 'login' })}>{t('Войти')}</Button>
        <Button variant="primary" onClick={() => go({ screen: 'account', tab: 'join' })}>
          {t('Создать аккаунт')}
        </Button>
      </div>
    </section>
  )
}
