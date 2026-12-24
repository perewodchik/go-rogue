import { useI18n } from '@tropa/i18n'
import type { FoxFlaw, FoxStep, FoxView } from '@tropa/protocol'
import { Button, Card, cx, NoteBox } from '@tropa/ui'
import { useState } from 'react'
import { enter, forget, leave } from '../core/session.ts'
import styles from './FoxPane.module.css'
import { type Login, LoginForm } from './LoginForm.tsx'
import { useAsk } from './use-ask.ts'

/** Вход в Fox. Пока он идёт, вместо полей видно, на каком он шаге. */
export function LoginCard({ view: { status, step, flaw, saved } }: { view: FoxView }) {
  const { t } = useI18n()
  // Логин и пароль живут здесь: после отказа их не набирают заново.
  const [login, setLogin] = useState<Login>({ name: '', password: '', keep: true })
  return (
    <Card className={styles['card']}>
      <h1>{t('Партия на Fox')}</h1>
      {status === 'enter' ? (
        <Entering step={step} />
      ) : saved ? (
        <SavedLogin name={saved} flaw={flaw} />
      ) : (
        <LoginForm login={login} flaw={flaw} onChange={(part) => setLogin({ ...login, ...part })} />
      )}
    </Card>
  )
}

/** Сами не входим: Fox закрыл бы партию, которую человек играет в их программе. */
function SavedLogin({ name, flaw }: { name: string; flaw: FoxFlaw | null }) {
  const { t } = useI18n()
  const { isAsking, warning, ask } = useAsk(flaw)
  return (
    <>
      {warning && (
        <NoteBox small tone="bad" role="alert">
          {warning}
        </NoteBox>
      )}
      <p>{t('Пароль запомнен, набирать его не нужно.')}</p>
      <Button
        variant="primary"
        wide
        disabled={isAsking}
        onClick={() => void ask(() => enter({ saved: true }))}
      >
        {t('Войти как {name}', { name })}
      </Button>
      <Button wide disabled={isAsking} onClick={() => void ask(forget)}>
        {t('Забыть пароль и войти другим')}
      </Button>
    </>
  )
}

function Entering({ step }: { step: FoxStep | null }) {
  const { t } = useI18n()
  const steps: [FoxStep, string][] = [
    ['login', t('Проверяем пароль')],
    ['server', t('Ищем игровой сервер')],
    ['halls', t('Загружаем залы')],
  ]
  const at = Math.max(
    0,
    steps.findIndex(([id]) => id === step),
  )
  return (
    <>
      <ol className={styles['steps']} aria-live="polite">
        {steps.map(([id, text], i) => (
          <li
            key={id}
            className={cx(i < at && styles['done'], i === at && styles['now'])}
            aria-current={i === at ? 'step' : undefined}
          >
            {text}
          </li>
        ))}
      </ol>
      <Button onClick={() => void leave()}>{t('Отменить')}</Button>
    </>
  )
}
