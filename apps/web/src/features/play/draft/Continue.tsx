import { people, type PersonId } from '@tropa/content'
import { otherColor } from '@tropa/go'
import type { GameBrief } from '@tropa/protocol'
import { Button, cx, Icon, Portrait, SignPortrait } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { faceOf, type OpenGame, openGames, saveOpenGame, seatName, useSaved } from '../../../model/index.ts'
import { open, openGame } from '../../../nav/index.ts'
import { useIsPhone } from '../../../table/index.ts'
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
  return ms >= HOUR ? `${Math.floor(ms / HOUR)} ч` : `${Math.max(1, Math.floor(ms / 6e4))} мин`
}

function serverRow(game: GameBrief): Row {
  const { id, n, len, phase, mine, host, players, turn, you, left } = game
  const isWaiting = phase === 'wait'
  const foe = isWaiting ? (mine ? null : host) : players[otherColor(you ?? 'B')]
  const isMine = isWaiting ? !mine : phase === 'score' || turn === you
  const doing = isWaiting
    ? mine
      ? 'Ждём друга по ссылке'
      : 'Зовёт сыграть ещё раз'
    : phase === 'score'
      ? 'Считаете очки'
      : isMine
        ? 'Ваш ход'
        : 'Ходит соперник'
  return {
    id,
    face: foe ? <Portrait {...faceOf(foe.face as PersonId)} /> : <SignPortrait sign="?" />,
    name: foe ? seatName(foe) : 'Приглашение',
    state: left === null || isWaiting ? doing : `${doing}, осталось ${timeText(left)}`,
    size: isWaiting ? `${n}×${n}` : `${n}×${n} · ход ${len + 1}`,
    isMine,
    isUrgent: isMine && left !== null && left < 3 * HOUR,
    onOpen: () => openGame(id, { screen: 'dev', tool: 'play', page: 'friend' }),
  }
}

function botRow({ D, log }: OpenGame): Row {
  const n = Number(D['n'] ?? 9)
  return {
    id: D.id,
    face: <Portrait {...faceOf(D.foe as PersonId)} />,
    name: people[D.foe as PersonId].name,
    state: 'Ваш ход',
    size: `${n}×${n} · ход ${log.length + 1}`,
    isMine: true,
    onOpen: () => open({ kind: 'resume', game: D.id }),
    onDrop: () => saveOpenGame(D.id, null),
  }
}

/** Начатые партии с друзьями и с соперниками тропы вместе. Сначала те, где ждёт живой человек. */
export function Continue({ hasServer }: { hasServer: boolean }) {
  const bots = openGames(useSaved()).toReversed().map(botRow)
  const friends = useServerGames(hasServer).map(serverRow)
  const [isWhole, setWhole] = useState(false)
  const shown = SHOWN[useIsPhone() ? 0 : 1]
  const rows = [...friends.sort((a, b) => Number(b.isMine) - Number(a.isMine)), ...bots]
  if (!rows.length) return null
  const hidden = rows.length - shown
  return (
    <section className={styles['continue']} aria-label="Продолжить">
      <header>
        <h2>Продолжить</h2>
        {hidden > 0 && (
          <button type="button" aria-expanded={isWhole} onClick={() => setWhole(!isWhole)}>
            {isWhole ? 'Свернуть' : `Ещё ${hidden}`}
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
  const [isAsking, setAsking] = useState(false)
  if (isAsking)
    return (
      <li className={styles['asking']}>
        <b>Убрать партию?</b>
        <Button onClick={() => setAsking(false)}>Оставить</Button>
        <Button variant="danger" onClick={row.onDrop}>
          Убрать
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
          aria-label={`Убрать партию: ${row.name}`}
          onClick={() => setAsking(true)}
        >
          <Icon name="close" />
        </button>
      )}
    </li>
  )
}
