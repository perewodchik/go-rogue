import { useI18n } from '@tropa/i18n'
import { Confirm, NoteBox } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { changePassword } from '../../../model/index.ts'
import { errorText, ServerError } from '../../../platform/index.ts'
import { SecretField } from '../entry/SecretField.tsx'
import { flawOf, useFlaw } from '../entry/use-flaw.ts'

type Name = 'old' | 'fresh'
export function PasswordForm({ onDone, onCancel }: { onDone(): void; onCancel(): void }) {
  const { t } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const [old, setOld] = useState('')
  const [fresh, setFresh] = useState('')
  const [isBusy, setBusy] = useState(false)
  const { setFlaw, at, common, clear } = useFlaw<Name>(box)
  useEffect(() => box.current!.querySelector('input')!.focus({ preventScroll: true }), [])

  const send = async () => {
    const empty = !old ? 'old' : !fresh ? 'fresh' : null
    if (empty) return setFlaw({ field: empty, text: t('Впишите пароль.') })
    setBusy(true)
    try {
      await changePassword(old, fresh)
      onDone()
    } catch (error) {
      setBusy(false)
      const isOld = error instanceof ServerError && error.code === 'password_bad'
      setFlaw({ field: isOld ? 'old' : flawOf(error).field ? 'fresh' : '', text: errorText(error) })
    }
  }
  return (
    <Confirm
      yes={t('Сменить')}
      no={t('Отмена')}
      danger={false}
      busy={isBusy}
      onYes={() => void send()}
      onNo={onCancel}
    >
      <div ref={box} style={{ display: 'contents' }}>
        <SecretField
          label={t('Старый пароль')}
          name="old"
          value={old}
          onChange={(value) => {
            clear('old')
            setOld(value)
          }}
          error={at('old')}
        />
        <SecretField
          label={t('Новый пароль')}
          name="fresh"
          isNew
          value={fresh}
          onChange={(value) => {
            clear('fresh')
            setFresh(value)
          }}
          note={t('Не короче 8 знаков.')}
          error={at('fresh')}
        />
        <NoteBox small tone="bad" role="alert" hidden={!common}>
          {common}
        </NoteBox>
      </div>
    </Confirm>
  )
}
