import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useAccount } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import styles from './Home.module.css'

/** Гостю одной строкой: зачем аккаунт. Сама форма на отдельной странице. */
export function Invite() {
  const { t } = useI18n()
  const isGuest = useAccount(({ user, server }) => !user && server !== 'asking')
  if (!isGuest) return null
  return (
    <div className={styles['strip']}>
      <p>{t('Пока прогресс только в этом браузере. С аккаунтом он будет на всех ваших устройствах.')}</p>
      <Button onClick={() => go({ screen: 'account', tab: 'join' })}>{t('Сохранить прогресс')}</Button>
    </div>
  )
}
