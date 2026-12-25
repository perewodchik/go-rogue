import { useI18n } from '@tropa/i18n'
import { Button, ButtonLink, Card, Field, NoteBox, PasswordField } from '@tropa/ui'
import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { OGS, errorText, ServerError } from '../../../platform/index.ts'
import { canLogin, isFramed, isSafeSite, login } from '../core/login.ts'
import { useOgs } from '../core/session.ts'
import styles from './LoginCard.module.css'
import pane from './OgsPane.module.css'

/** Предложение войти. Без аккаунта на OGS можно только смотреть. */
export function LoginCard() {
  const { t } = useI18n()
  const ways = () => {
    if (isFramed())
      return (
        <p>
          <Marked words={['start.cmd']}>
            {t(
              'Здесь страница показана внутри другого сайта, связь с OGS в нём закрыта. Чтобы играть с людьми, откройте прототип у себя через start.cmd.',
            )}
          </Marked>
        </p>
      )
    if (!canLogin())
      return (
        <p>
          <Marked words={['start.cmd']}>
            {t(
              'Для входа нужен адрес, а страница открыта как файл. Запустите start.cmd рядом с index.html. Смотреть партии можно и так.',
            )}
          </Marked>
        </p>
      )
    if (!isSafeSite())
      return <p>{t('Сайт открыт без шифрования, пароль здесь вводить нельзя. Нужен адрес с https.')}</p>
    return <LoginForm />
  }
  return (
    <Card className={pane['card']}>
      <h1>{t('Партия с живым человеком')}</h1>
      <p>{t('Играем через OGS, это бесплатный сервер online-go.com. Войдите логином и паролем OGS.')}</p>
      {ways()}
    </Card>
  )
}

function LoginForm() {
  const { t } = useI18n()
  const fault = useOgs((state) => state.fault)
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [isAsking, setAsking] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const form = useRef<HTMLFormElement>(null)
  const isWrong = error instanceof ServerError && error.code === 'login_bad'
  const warning = error ? (isWrong ? '' : errorText(error)) : fault
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const empty = !name.trim() ? 'name' : !password.trim() ? 'password' : null
    if (empty) return form.current!.querySelector<HTMLInputElement>(`[name=${empty}]`)!.focus()
    setError(null)
    setAsking(true)
    // Вошли: вместо этой карточки сразу появится быстрая партия.
    await login({ name: name.trim(), password }).catch((flaw: unknown) => {
      setError(flaw)
      setAsking(false)
    })
  }
  return (
    <form ref={form} className={pane['card']} noValidate onSubmit={(event) => void submit(event)}>
      {warning && (
        <NoteBox small tone="bad" role="alert">
          {warning}
        </NoteBox>
      )}
      <Field
        label={t('Логин OGS')}
        name="name"
        maxLength={100}
        spellCheck={false}
        autoCapitalize="none"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {/* new-password: чтобы браузер не подставил сюда пароль от аккаунта «Тропы». */}
      <PasswordField
        label={t('Пароль OGS')}
        name="password"
        autoComplete="new-password"
        show={t('Показать')}
        hide={t('Скрыть')}
        error={isWrong ? errorText(error) : null}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <p className={styles['small']}>
        {t('Пароль уходит на OGS через наш сервер. Мы его не храним и никуда не записываем.')}
      </p>
      <Button type="submit" variant="primary" wide disabled={isAsking}>
        {isAsking ? t('Входим…') : t('Войти в OGS')}
      </Button>
      <ButtonLink href={`${OGS}/register`} target="_blank" rel="noopener" wide>
        {t('Завести аккаунт на сайте OGS')}
      </ButtonLink>
    </form>
  )
}

/** Выделяет слова, которые человек увидит на другом экране. */
function Marked({ children, words }: { children: string; words: string[] }): ReactNode {
  return children
    .split(new RegExp(`(${words.map((word) => word.replace(/\./g, '\\.')).join('|')})`))
    .map((part, i) => (words.includes(part) ? <b key={i}>{part}</b> : part))
}
