import { i18n, useI18n } from '@tropa/i18n'
import { people, type PersonId } from '@tropa/content'
import { otherColor } from '@tropa/go'
import type { GameBrief } from '@tropa/protocol'
import { Button, cx, Icon, Portrait, SignPortrait } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { faceOf, type OpenGame, openGames, saveOpenGame, seatName, useSaved } from '../../model/index.ts'
import { open, openGame } from '../../nav/index.ts'
import { useIsPhone } from '../../table/index.ts'
import styles from './Continue.module.css'
import { useServerGames } from './use-server-games.ts'

/** Столько видно сразу, на телефоне и на экране пошире: новая партия не должна уезжать вниз. */
const SHOWN = [2, 3] as const
const HOUR = 36e5

interface Row {
  id: string
  face: ReactNode
  name: string
  state: string
  size: string
  /** Ждут человека, а не соперника. */
  isMine: boolean
  /** Осталось меньше трёх часов. */
  isUrgent?: boolean
  onOpen(): void
  onDrop?(): void
}

function timeText(ms: number): string {
  const { t } = i18n.now
  return ms >= HOUR
    ? t('{n} ч', { n: Math.floor(ms / HOUR) })
    : t('{n} мин', { n: Math.max(1, Math.floor(ms / 6e4)) })
}

const sizeText = (n: number, len: number) => `${n}×${n} · ${i18n.now.t('ход {k}', { k: len + 1 })}`

function serverRow(game: GameBrief): Row {
  const { t } = i18n.now
  const { id, n, len, phase, mine, host, players, turn, you, left } = game
  const isWaiting = phase === 'wait'
  const foe = isWaiting ? (mine ? null : host) : players[otherColor(you ?? 'B')]
  const isMine = isWaiting ? !mine : phase === 'score' || turn === you
  const doing = isWaiting
    ? mine
      ? t('Ждём друга по ссылке')
      : t('Зовёт сыграть ещё раз')
    : phase === 'score'
      ? t('Считаете очки')
      : isMine
        ? t('Ваш ход')
        : t('Ходит соперник')
  return {
    id,
    face: foe ? <Portrait {...faceOf(foe.face as PersonId)} /> : <SignPortrait sign="?" />,
    name: foe ? seatName(foe) : t('Приглашение'),
    state:
      left === null || isWaiting
        ? doing
        : t('{state}, осталось {time}', { state: doing, time: timeText(left) }),
    size: isWaiting ? `${n}×${n}` : sizeText(n, len),
    isMine,
    isUrgent: isMine && left !== null && left < 3 * HOUR,
    onOpen: () => openGame(id, { screen: 'play', section: 'friend' }),
  }
}

function botRow({ D, log }: OpenGame): Row {
  const { t } = i18n.now
  const n = Number(D['n'] ?? 9)
  return {
    id: D.id,
    face: <Portrait {...faceOf(D.foe as PersonId)} />,
    name: t(people[D.foe as PersonId].name),
    state: t('Ваш ход'),
    size: sizeText(n, log.length),
    isMine: true,
    onOpen: () => open({ kind: 'resume', game: D.id }),
    onDrop: () => saveOpenGame(D.id, null),
  }
}

/** Начатые партии с друзьями и с соперниками тропы вместе. Сначала те, где ждёт живой человек. */
export function Continue({ hasServer }: { hasServer: boolean }) {
  const { t } = useI18n()
  const bots = openGames(useSaved()).toReversed().map(botRow)
  const friends = useServerGames(hasServer).map(serverRow)
  const [isWhole, setWhole] = useState(false)
  const shown = SHOWN[useIsPhone() ? 0 : 1]
  const rows = [...friends.sort((a, b) => Number(b.isMine) - Number(a.isMine)), ...bots]
  if (!rows.length) return null
  const hidden = rows.length - shown
  return (
    <section className={styles['continue']} aria-label={t('Продолжить')}>
      <header>
        <h2>{t('Продолжить')}</h2>
        {hidden > 0 && (
          <button type="button" aria-expanded={isWhole} onClick={() => setWhole(!isWhole)}>
            {isWhole ? t('Свернуть') : t('Ещё {n}', { n: hidden })}
          </button>
        )}
      </header>
      <ul>
        {(isWhole ? rows : rows.slice(0, shown)).map((row) => (
          <Item key={row.id} row={row} />
        ))}
      </ul>
    </section>
  )
}

function Item({ row }: { row: Row }) {
  const { t } = useI18n()
  const [isAsking, setAsking] = useState(false)
  if (isAsking)
    return (
      <li className={styles['asking']}>
        <b>{t('Убрать партию?')}</b>
        <Button onClick={() => setAsking(false)}>{t('Оставить')}</Button>
        <Button variant="danger" onClick={row.onDrop}>
          {t('Убрать')}
        </Button>
      </li>
    )
  return (
    <li className={cx(row.isMine && styles['mine'], row.isUrgent && styles['urgent'])}>
      <button type="button" className={styles['open']} onClick={row.onOpen}>
        {row.face}
        <span>
          <b>{row.name}</b>
          <small>{row.size}</small>
          <em>{row.state}</em>
        </span>
        <Icon name="next" />
      </button>
      {row.onDrop && (
        <button
          type="button"
          className={styles['drop']}
          aria-label={t('Убрать партию: {foe}', { foe: row.name })}
          onClick={() => setAsking(true)}
        >
          <Icon name="close" />
        </button>
      )}
    </li>
  )
}
