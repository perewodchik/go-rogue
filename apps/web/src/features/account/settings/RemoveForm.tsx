import { useI18n } from '@tropa/i18n'
import { Confirm, NoteBox } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { removeAccount } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { errorText, ServerError } from '../../../platform/index.ts'
import { SecretField } from '../entry/SecretField.tsx'
import { useFlaw } from '../entry/use-flaw.ts'

export function RemoveForm({ onCancel }: { onCancel(): void }) {
  const { t } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const [password, setPassword] = useState('')
  const [isBusy, setBusy] = useState(false)
  const { setFlaw, at, common, clear } = useFlaw<'password'>(box)
  useEffect(() => box.current!.querySelector('input')!.focus({ preventScroll: true }), [])

  const send = async () => {
    if (!password) return setFlaw({ field: 'password', text: t('Впишите пароль.') })
    setBusy(true)
    try {
      await removeAccount(password)
      go({ screen: 'account' }, { replace: true })
    } catch (error) {
      setBusy(false)
      const isBad = error instanceof ServerError && error.code === 'password_bad'
      setFlaw({ field: isBad ? 'password' : '', text: errorText(error) })
    }
  }
  return (
    <Confirm
      title={t('Удалить аккаунт навсегда?')}
      text={t('Прогресс и история на сервере исчезнут. У соперников партии останутся, но без вашего имени.')}
      yes={t('Удалить')}
      no={t('Отмена')}
      busy={isBusy}
      onYes={() => void send()}
      onNo={onCancel}
    >
      <div ref={box} style={{ display: 'contents' }}>
        <SecretField
          label={t('Пароль')}
          name="password"
          value={password}
          onChange={(value) => {
            clear('password')
            setPassword(value)
          }}
          error={at('password')}
        />
        <NoteBox small tone="bad" role="alert" hidden={!common}>
          {common}
        </NoteBox>
      </div>
    </Confirm>
  )
}
