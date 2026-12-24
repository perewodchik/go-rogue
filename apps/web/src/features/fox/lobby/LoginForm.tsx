import { useI18n } from '@tropa/i18n'
import type { FoxFlaw } from '@tropa/protocol'
import { Button, ButtonLink, Field, NoteBox, PasswordField, Switch } from '@tropa/ui'
import { type FormEvent, useRef } from 'react'
import { enter } from '../core/session.ts'
import { flawText } from '../core/words.ts'
import styles from './FoxPane.module.css'
import { useAsk } from './use-ask.ts'

/** Регистрация для тех, кто не в Китае. Там проверка «не робот», поэтому только страница самого Fox. */
const REGISTER = 'https://account.foxwq.com/reg/foreign.html'

export interface Login {
  name: string
  password: string
  /** Запомнить вход. */
  keep: boolean
}
export interface LoginFormProps {
  login: Login
  flaw: FoxFlaw | null
  onChange(part: Partial<Login>): void
}
export function LoginForm({ login, flaw, onChange }: LoginFormProps) {
  const { t } = useI18n()
  const { isAsking, warning, ask } = useAsk(flaw)
  const form = useRef<HTMLFormElement>(null)
  const { name, password, keep } = login
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const empty = !name.trim() ? 'name' : !password.trim() ? 'password' : null
    if (empty) form.current!.querySelector<HTMLInputElement>(`[name=${empty}]`)!.focus()
    else void ask(() => enter({ name: name.trim(), password, keep }))
  }
  return (
    <form ref={form} className={styles['form']} noValidate onSubmit={submit}>
      <p>{t('Fox это китайский сервер го, живой соперник находится быстро. Войдите аккаунтом Fox.')}</p>
      {warning && (
        <NoteBox small tone="bad" role="alert">
          {warning}
        </NoteBox>
      )}
      <Field
        label={t('Логин Fox')}
        name="name"
        maxLength={64}
        spellCheck={false}
        autoCapitalize="none"
        value={name}
        onChange={(event) => onChange({ name: event.target.value })}
      />
      {/* new-password: чтобы браузер не подставил сюда пароль от аккаунта «Тропы». */}
      <PasswordField
        label={t('Пароль Fox')}
        name="password"
        autoComplete="new-password"
        show={t('Показать')}
        hide={t('Скрыть')}
        error={flaw === 'password' && !isAsking ? flawText(flaw) : null}
        value={password}
        onChange={(event) => onChange({ password: event.target.value })}
      />
      <Switch label={t('Запомнить пароль')} on={keep} onChange={(on) => onChange({ keep: on })} />
      <p className={styles['small']}>
        {t('Fox запрещает чужие программы и может закрыть аккаунт. Лучше войти запасным.')}
      </p>
      <Button type="submit" variant="primary" wide disabled={isAsking}>
        {t('Войти в Fox')}
      </Button>
      <ButtonLink href={REGISTER} target="_blank" rel="noopener" wide>
        {t('Завести аккаунт на сайте Fox')}
      </ButtonLink>
    </form>
  )
}
