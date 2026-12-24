import { useI18n } from '@tropa/i18n'
import { Button, ButtonLink, Card, TextInput } from '@tropa/ui'
import { type ReactNode, useRef, useState } from 'react'
import { copyText } from '../../../platform/index.ts'
import { canLogin, isFramed, login } from '../core/login.ts'
import { OGS, returnAddress, setClient, useOgs } from '../core/session.ts'
import styles from './LoginCard.module.css'
import pane from './OgsPane.module.css'

/** Предложение войти. Без аккаунта на OGS можно только смотреть. */
export function LoginCard() {
  const { t } = useI18n()
  const { client, fault } = useOgs()
  const [isSetup, setSetup] = useState(false)
  const [flaw, setFlaw] = useState('')
  const enter = () => login().catch((error: Error) => setFlaw(error.message))
  const warning = flaw || fault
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
    if (!client || isSetup) return <Setup onDone={() => setSetup(false)} />
    return (
      <>
        <Button variant="primary" wide onClick={() => void enter()}>
          {t('Войти через OGS')}
        </Button>
        <button
          type="button"
          className={pane['link']}
          onClick={() => {
            setSetup(true)
            setFlaw('')
          }}
        >
          {t('Сменить код приложения')}
        </button>
      </>
    )
  }
  return (
    <Card className={pane['card']}>
      <h1>{t('Партия с живым человеком')}</h1>
      <p>
        {t(
          'Играем через OGS, это бесплатный сервер online-go.com. Пароль вы вводите у них, сюда он не попадает.',
        )}
      </p>
      {warning && <p>{warning}</p>}
      {ways()}
    </Card>
  )
}

/** Один раз: завести приложение на сайте OGS и вставить его код. */
function Setup({ onDone }: { onDone(): void }) {
  const { t } = useI18n()
  const [code, setCode] = useState(useOgs.getState().client)
  const field = useRef<HTMLInputElement>(null)
  const save = () => {
    if (!code.trim()) return field.current!.focus()
    setClient(code)
    onDone()
  }
  return (
    <ol className={styles['steps']}>
      <li>
        <span>{t('Откройте страницу приложений OGS и создайте новое. Это делают один раз.')}</span>
        <ButtonLink href={`${OGS}/oauth2/applications/`} target="_blank" rel="noopener">
          {t('Приложения OGS')}
        </ButtonLink>
      </li>
      <li>
        <span>
          <Marked words={['Public', 'Authorization code']}>
            {t('Тип клиента Public, вид доступа Authorization code, адрес возврата:')}
          </Marked>
        </span>
        <ReturnAddress />
      </li>
      <li>
        <label htmlFor="ogs-client">{t('Вставьте сюда Client id, он не секретный')}</label>
        <span className={styles['copy']}>
          <TextInput
            ref={field}
            id="ogs-client"
            autoComplete="off"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && save()}
          />
          <Button variant="primary" onClick={save}>
            {t('Дальше')}
          </Button>
        </span>
      </li>
    </ol>
  )
}

function ReturnAddress() {
  const { t } = useI18n()
  const [isCopied, setCopied] = useState(false)
  const address = useRef<HTMLElement>(null)
  const copy = async () => {
    if (await copyText(returnAddress())) setCopied(true)
    else getSelection()!.selectAllChildren(address.current!)
  }
  return (
    <span className={styles['copy']}>
      <code ref={address}>{returnAddress()}</code>
      <Button onClick={() => void copy()}>{isCopied ? t('Готово') : t('Скопировать')}</Button>
    </span>
  )
}

/** Выделяет слова, которые человек увидит на другом экране. */
function Marked({ children, words }: { children: string; words: string[] }): ReactNode {
  return children
    .split(new RegExp(`(${words.map((word) => word.replace(/\./g, '\\.')).join('|')})`))
    .map((part, i) => (words.includes(part) ? <b key={i}>{part}</b> : part))
}
