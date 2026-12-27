import { useI18n } from '@tropa/i18n'
import { Button, Card, cx, type Option, Segmented, TextInput } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { clockText } from '../../../table/index.ts'
import { useOwnGame } from '../core/own-game.ts'
import { botsFor } from '../core/seek.ts'
import { logout, useOgs } from '../core/session.ts'
import type { Speed } from '../core/types.ts'
import pane from './OgsPane.module.css'
import { useMyGames, useSeek, useTerms, type Waiting } from './quick.ts'
import styles from './QuickGame.module.css'

/** Найти соперника, позвать по нику или сыграть с ботом. */
export function QuickGame() {
  const { t } = useI18n()
  const { waiting, flaw, find, call, stop } = useSeek()
  const isOffline = useOgs(({ status }) => status !== 'on')
  return (
    <Card className={pane['card']}>
      <header className={styles['header']}>
        <h1>{t('Быстрая партия')}</h1>
        <Account />
      </header>
      <StartedGames />
      <Terms />
      {flaw && <p>{flaw}</p>}
      {waiting ? (
        <Seeking waiting={waiting} onStop={stop} />
      ) : (
        <>
          <Button variant="primary" wide disabled={isOffline} onClick={find}>
            {t('Найти соперника')}
          </Button>
          <CallByName disabled={isOffline} onCall={(name) => call(name, name)} />
          <Bots onCall={(id, name) => void call(id, name)} />
        </>
      )}
    </Card>
  )
}

export function Account() {
  const { t } = useI18n()
  const { status, user } = useOgs()
  return (
    <p className={styles['account']}>
      <i className={cx(styles['lamp'], styles[status])} />
      <b>{user?.name || 'OGS'}</b>
      <span className={styles['soft']}>{rankText(user?.rank)}</span>
      <button type="button" className={cx(pane['link'], styles['leave'])} onClick={logout}>
        {t('Выйти')}
      </button>
    </p>
  )
}

const MOST = 4
export function StartedGames() {
  const { t } = useI18n()
  const own = useOwnGame((state) => state.game)
  const games = useMyGames().filter(({ id }) => id !== own?.id)
  const row = (id: number, title: string, note: string) => (
    <button key={id} type="button" className={styles['game']} onClick={() => open({ kind: 'live', id })}>
      <b>{title}</b>
      <span>{note}</span>
    </button>
  )
  return (
    <>
      {own && row(own.id, t('Партия идёт: {foe}', { foe: own.foe }), t('Вернуться за доску'))}
      {games
        .slice(0, MOST)
        .map(({ id, foe, n, isMyTurn }) =>
          row(id, `${foe}, ${n}×${n}`, isMyTurn ? t('Ваш ход') : t('Ходит соперник')),
        )}
    </>
  )
}

function Terms() {
  const { t } = useI18n()
  const { n, speed } = useTerms()
  const speeds: Option<Speed>[] = [
    { value: 'blitz', label: t('Блиц') },
    { value: 'rapid', label: t('Быстро') },
    { value: 'live', label: t('Спокойно') },
  ]
  return (
    <>
      <div className={styles['line']}>
        <span>{t('Доска')}</span>
        <Segmented
          label={t('Доска')}
          options={[9, 13, 19].map((size) => ({ value: size, label: `${size}×${size}` }))}
          value={n}
          onChange={(size) => useTerms.setState({ n: size })}
        />
      </div>
      <div className={styles['line']}>
        <span>{t('Темп')}</span>
        <Segmented
          label={t('Темп')}
          options={speeds}
          value={speed}
          onChange={(value) => useTerms.setState({ speed: value })}
        />
      </div>
    </>
  )
}

function Seeking({ waiting, onStop }: { waiting: Waiting; onStop(): void }) {
  const { t } = useI18n()
  const [passed, setPassed] = useState('')
  useEffect(() => {
    const timer = setInterval(() => setPassed(clockText((Date.now() - waiting.since) / 1000)), 500)
    return () => clearInterval(timer)
  }, [waiting])
  return (
    <div className={styles['seek']}>
      <p>
        <b>{waiting.text}</b>
        <span className={styles['soft']}>{passed}</span>
      </p>
      <Button onClick={onStop}>{t('Отменить')}</Button>
    </div>
  )
}

function CallByName({ disabled, onCall }: { disabled: boolean; onCall(name: string): Promise<void> }) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [isBusy, setBusy] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const call = async () => {
    if (disabled || isBusy) return
    if (!name.trim()) return field.current!.focus()
    setBusy(true)
    await onCall(name.trim())
    setBusy(false)
  }
  return (
    <div className={styles['call']}>
      <label htmlFor="ogs-nick">{t('Позвать по нику OGS')}</label>
      <div>
        <TextInput
          ref={field}
          id="ogs-nick"
          autoComplete="off"
          spellCheck={false}
          placeholder={t('Ник')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && void call()}
        />
        <Button disabled={disabled || isBusy} onClick={() => void call()}>
          {t('Позвать')}
        </Button>
      </div>
    </div>
  )
}

function Bots({ onCall }: { onCall(id: number, name: string): void }) {
  const { t } = useI18n()
  const { bots, user } = useOgs()
  const choices = botsFor(bots, useTerms(), user?.rank)
  if (!choices.length) return null
  return (
    <div className={styles['bots']}>
      <span>{t('Бот, если людей нет:')}</span>
      {choices.map(({ id, name, rank }) => (
        <Button key={id} onClick={() => onCall(id, name)}>
          {name} <small>{rankText(rank)}</small>
        </Button>
      ))}
    </div>
  )
}
