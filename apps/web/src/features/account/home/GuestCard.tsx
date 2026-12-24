import { useI18n } from '@tropa/i18n'
import { Button, Card, cx } from '@tropa/ui'
import { useState } from 'react'
import { claimGuest, guestLeftover, leaveGuest, useAccount, useSaved } from '../../../model/index.ts'
import styles from './GuestCard.module.css'

/** До входа здесь занимались без аккаунта: предлагаем перенести. */
export function GuestCard({ className, onMoved }: { className?: string; onMoved(): void }) {
  const { t } = useI18n()
  useAccount()
  const left = guestLeftover(useSaved())
  const [isBusy, setBusy] = useState(false)
  if (!left) return null
  const { lessons, games } = left
  const what = [
    lessons && t('{n} урок|{n} урока|{n} уроков', { n: lessons }),
    games && t('{n} партия|{n} партии|{n} партий', { n: games }),
  ]
  const take = async () => {
    setBusy(true)
    await claimGuest()
    setBusy(false)
    onMoved()
  }
  return (
    <Card className={cx(styles['guest'], className)}>
      <div>
        <h2>{t('Перенести прогресс гостя?')}</h2>
        <p>
          {t('До входа вы занимались здесь без аккаунта: {what}.', { what: what.filter(Boolean).join(', ') })}
        </p>
      </div>
      <div className={styles['actions']}>
        <Button onClick={leaveGuest}>{t('Не нужно')}</Button>
        <Button variant="primary" disabled={isBusy} onClick={() => void take()}>
          {t('Перенести')}
        </Button>
      </div>
    </Card>
  )
}
