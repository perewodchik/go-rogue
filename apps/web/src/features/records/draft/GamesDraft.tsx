// Законченные партии на OGS и Fox: сразу свои, чужие по нику или ссылке, если попросят.
import { type Color, otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button, cx, NoteBox, Photo, StoneDot, TextInput } from '@tropa/ui'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { rankText, sumText } from '../../../model/index.ts'
import type { PastGame, PastServer } from '../past/past-game.ts'
import { DAY, type Past, pasts } from '../past/past.ts'
import styles from './GamesDraft.module.css'
import { gameIn, isOddLink, openLink } from './links.ts'

export interface GamesDraftProps {
  from: PastServer
  /** Ник вошедшего. Пустой: гость. */
  own: string
  /** Кто вошёл и кнопка «Выйти». */
  account?: ReactNode
}
export function GamesDraft({ from, own, account }: GamesDraftProps) {
  const past = pasts[from]
  const { asked, found, busy, flaw } = useStore(past.state)
  const [isOther, setOther] = useState(!!asked && asked !== own)
  const isSearch = isOther || !own
  const needsOwn = !isSearch && asked !== own && !busy && !flaw
  useEffect(() => {
    if (needsOwn) void past.find(own)
  }, [past, own, needsOwn])
  // Вернулись из партии: список на месте, новые партии подставятся сами.
  useEffect(() => void past.refresh(), [past])
  const whose = isSearch ? (found && asked !== own ? `Партии: ${found.name}` : 'Чужие партии') : 'Мои партии'
  const isShown = !!found && (isSearch ? asked !== own : asked === own)
  return (
    <section className={styles['card']} aria-label="Законченные партии">
      <header>
        <h2>{own ? whose : isShown ? whose : 'Посмотреть партии'}</h2>
        {!isSearch && account}
        {own && (
          <Button onClick={() => (past.state.setState({ flaw: '' }), setOther(!isOther))}>
            {isOther ? 'Мои партии' : 'Чужие партии'}
          </Button>
        )}
      </header>
      {isSearch && <Search from={from} past={past} isBusy={!!busy} />}
      {flaw && (
        <NoteBox small tone="bad" role="alert">
          {flaw}
        </NoteBox>
      )}
      {isShown ? (
        <List past={past} />
      ) : (
        busy === 'list' && <p className={styles['empty']}>Загружаем партии…</p>
      )}
      {!isShown && !busy && flaw && !isSearch && (
        <Button onClick={() => void past.find(own)}>Попробовать ещё раз</Button>
      )}
    </section>
  )
}

function Search({ from, past, isBusy }: { from: PastServer; past: Past; isBusy: boolean }) {
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const find = () => {
    const wanted = text.trim()
    if (!wanted) return field.current!.focus()
    const id = gameIn(from, wanted)
    if (id) return void past.work('link', () => openLink(from, id))
    if (isOddLink(wanted)) return past.state.setState({ flaw: 'В этой ссылке нет партии.' })
    void past.find(wanted)
  }
  return (
    <form
      className={styles['search']}
      onSubmit={(event) => {
        event.preventDefault()
        find()
      }}
    >
      <TextInput
        ref={field}
        aria-label="Ник или ссылка на партию"
        placeholder="Ник или ссылка на партию"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={300}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" disabled={isBusy}>
        Показать
      </Button>
    </form>
  )
}

function List({ past }: { past: Past }) {
  const { found, shown, busy } = useStore(past.state)
  if (!found) return null
  const games = found.games.slice(0, shown)
  if (!games.length) return <p className={styles['empty']}>Законченных партий пока нет.</p>
  return (
    <>
      <ul>
        {games.map((game) => (
          <li key={game.id}>
            <Row
              game={game}
              of={found.name}
              isOpening={busy === game.id}
              onOpen={() => void past.open(game)}
            />
          </li>
        ))}
      </ul>
      {(found.more || found.games.length > shown) && (
        <Button disabled={!!busy} onClick={() => void past.more()}>
          {busy === 'list' ? 'Загружаем…' : 'Показать ещё'}
        </Button>
      )}
    </>
  )
}

/** Победа это или поражение, уже сказано рядом: остаётся, как именно. */
const howText = (text: string): string =>
  / сдаётся$/.test(text) ? 'сдача' : text.replace(/^(Чёрные|Белые) выиграли,? ?/, '')

const sideOf = ({ players }: PastGame, name: string): Color =>
  players.W.name.toLowerCase() === name.toLowerCase() ? 'W' : 'B'

interface RowProps {
  game: PastGame
  /** Чьими глазами смотрим: от этого зависит, победа это или поражение. */
  of: string
  isOpening: boolean
  onOpen(): void
}
function Row({ game, of, isOpening, onOpen }: RowProps) {
  const { date } = useI18n()
  const { players, n, count, at, result, winner } = game
  const me = sideOf(game, of)
  const foe = players[otherColor(me)]
  const outcome = !winner ? 'Без победителя' : winner === me ? 'Победа' : 'Поражение'
  return (
    <button type="button" className={styles['row']} aria-busy={isOpening} onClick={onOpen}>
      <span className={styles['face']}>
        <Photo src={foe.icon} name={foe.name} />
        <StoneDot color={otherColor(me)} />
      </span>
      <span className={styles['foe']}>
        <b>{foe.name}</b>
        <small>{rankText(foe.rank)}</small>
      </span>
      <span className={styles['sum']}>
        <b className={cx(winner && styles[winner === me ? 'won' : 'lost'])}>
          {isOpening ? 'Открываем…' : outcome}
        </b>
        <small>{howText(sumText({ sum: result }))}</small>
      </span>
      <span className={styles['when']}>
        <b>{`${n}×${n}`}</b>
        <small>{[at ? date(at, DAY) : '', count ? `ходов ${count}` : ''].filter(Boolean).join(' · ')}</small>
      </span>
    </button>
  )
}
