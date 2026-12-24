import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useState } from 'react'
import { claimGuest, guestLeftover, leaveGuest, useAccount, useSaved } from '../../../model/index.ts'
import styles from './Home.module.css'

/** До входа здесь занимались без аккаунта: предлагаем перенести. */
export function GuestCard({ onMoved }: { onMoved(): void }) {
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
    <section className={styles['strip']}>
      <div>
        <h2>{t('Перенести прогресс гостя?')}</h2>
        <p>
          {t('До входа вы занимались здесь без аккаунта: {what}.', { what: what.filter(Boolean).join(', ') })}
        </p>
      </div>
      <div className={styles['actions']}>
        <Button onClick={leaveGuest}>{t('Не нужно')}</Button>
        <Button disabled={isBusy} onClick={() => void take()}>
          {t('Перенести')}
        </Button>
      </div>
    </section>
  )
}
