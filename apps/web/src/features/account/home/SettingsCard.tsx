import { useI18n } from '@tropa/i18n'
import { Card, NoteBox } from '@tropa/ui'
import { useState } from 'react'
import { getSaved, getUser, logout, useAccount } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { downloadJson, errorText, request } from '../../../platform/index.ts'
import { LookSwitches } from '../../../table/index.ts'
import { PasswordForm } from './PasswordForm.tsx'
import { LeaveEverywhere, StartOver } from './questions.tsx'
import { RemoveForm } from './RemoveForm.tsx'
import styles from './SettingsCard.module.css'

type Question = 'password' | 'everywhere' | 'fresh' | 'remove'

/** Звук, координаты и всё, что можно сделать с аккаунтом. Вопрос раскрывается под своей кнопкой. */
export function SettingsCard({ className }: { className?: string }) {
  const { t } = useI18n()
  const isIn = useAccount((account) => !!account.user)
  const { question, told, isBusy, ask, close, save, leave, tellChanged } = useSettingsCard()
  const item = (name: string, onClick: () => void, className?: string) => (
    <button type="button" className={className} onClick={onClick}>
      {name}
    </button>
  )
  return (
    <Card className={className}>
      <h2>{t('Настройки')}</h2>
      <LookSwitches className={styles['switches']} only={['sound', 'coords']} />
      <div className={styles['list']}>
        {/* На телефоне мастерской в меню нет: там пять вкладок не помещаются. */}
        {item(t('Мастерская'), () => go({ screen: 'studio' }), styles['narrow'])}
        {isIn && item(t('Сменить пароль'), () => ask('password'))}
        {question === 'password' && <PasswordForm onDone={tellChanged} onCancel={close} />}
        {item(t('Скачать мои данные'), save)}
        {isIn && item(t('Выйти'), () => leave(false))}
        {isIn && item(t('Выйти на всех устройствах'), () => ask('everywhere'))}
        {question === 'everywhere' && (
          <LeaveEverywhere isBusy={isBusy} onYes={() => leave(true)} onNo={close} />
        )}
        {item(t('Начать с нуля'), () => ask('fresh'))}
        {question === 'fresh' && <StartOver isIn={isIn} onNo={close} />}
        {isIn && item(t('Удалить аккаунт'), () => ask('remove'), styles['red'])}
        {question === 'remove' && <RemoveForm onCancel={close} />}
      </div>
      <NoteBox small className={styles['told']} role="status" hidden={!told}>
        {told}
      </NoteBox>
    </Card>
  )
}

function useSettingsCard() {
  const { t } = useI18n()
  const [question, setQuestion] = useState<Question | null>(null)
  const [told, setTold] = useState('')
  const [isBusy, setBusy] = useState(false)
  const show = (next: Question | null, said = '') => {
    setQuestion(next)
    setTold(said)
  }
  const save = async () => {
    const state = getSaved()
    downloadJson('tropa-go.json', getUser() ? await request('GET /api/export') : { hero: state.hero, state })
  }
  const leave = async (everywhere: boolean) => {
    setBusy(true)
    try {
      await logout({ everywhere })
      go({ screen: 'account' }, { replace: true })
    } finally {
      setBusy(false)
    }
  }
  const tell = (error: unknown) => setTold(errorText(error))
  return {
    question,
    told,
    isBusy,
    ask: (next: Question) => show(next === question ? null : next),
    close: () => show(null),
    save: () => void save().catch(tell),
    leave: (everywhere: boolean) => {
      if (!isBusy) void leave(everywhere).catch(tell)
    },
    tellChanged: () => show(null, t('Пароль изменён. На других устройствах понадобится войти заново.')),
  }
}
