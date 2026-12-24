import { useI18n } from '@tropa/i18n'
import { Button, Chips } from '@tropa/ui'
import { useState } from 'react'
import { openGame } from '../../../nav/index.ts'
import { request } from '../../../platform/index.ts'
import { termsText } from '../game-terms.ts'
import { LinkBox } from '../LinkBox.tsx'
import { Waiting } from '../Waiting.tsx'
import { type Invite, setInvite } from './choice.ts'
import styles from './FriendPane.module.css'

/** Ссылка готова, друга ещё нет. */
export function Invitation({ invite, onCancel }: { invite: Invite; onCancel(): void }) {
  const i18n = useI18n()
  const { t } = i18n
  const [isBusy, setBusy] = useState(false)
  const cancel = async () => {
    if (isBusy) return
    setBusy(true)
    await request('POST /api/games/:id/do', { type: 'cancel' }, { id: invite.id }).catch(() => {})
    setInvite(null)
    onCancel()
  }
  return (
    <div className={styles['invitation']}>
      <div>
        <h1>{t('Отправьте ссылку другу')}</h1>
        <Chips className={styles['terms']} items={termsText(invite, i18n)} />
      </div>
      <LinkBox id={invite.id} />
      <Waiting>
        <span>{t('Ждём соперника. Страницу можно закрыть, партия останется в списке.')}</span>
      </Waiting>
      <div className={styles['actions']}>
        <Button onClick={() => openGame(invite.id)}>{t('Открыть доску')}</Button>
        <Button onClick={() => void cancel()}>{t('Отменить приглашение')}</Button>
      </div>
    </div>
  )
}
