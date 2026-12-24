import { type BoardView, wholeBoard } from '@tropa/board'
import { type Translator, useI18n } from '@tropa/i18n'
import { Card, StoneDot } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { PlainBoard } from '../../../table/index.ts'
import { type LinkStatus, useOgs } from '../core/session.ts'
import type { LiveGame, OgsPlayer } from '../core/types.ts'
import styles from './LiveNow.module.css'
import { type Featured, useLiveGames } from './use-live-games.ts'

const watch = (id: number) => open({ kind: 'live', id })
const MOST = 5

function noteOf(status: LinkStatus, games: LiveGame[] | null, { t }: Translator): string {
  if (status === 'lost') return t('Нет связи с OGS')
  if (status !== 'on') return t('Подключаемся к OGS')
  if (!games) return t('Загружаем партии')
  return games.length ? t('Можно зайти и посмотреть') : t('Сейчас открытых партий нет')
}

/** Партии сильных игроков: одна живой доской, остальные списком. */
export function LiveNow() {
  const i18n = useI18n()
  const status = useOgs((state) => state.status)
  const { games, featuredId, featured } = useLiveGames()
  const others = (games ?? []).filter(({ id }) => id !== featuredId).slice(0, MOST)
  return (
    <Card className={styles['card']}>
      <header>
        <h2>{i18n.t('Сейчас играют')}</h2>
        <p>{noteOf(status, games, i18n)}</p>
      </header>
      {featured && <FeaturedGame game={featured} />}
      <ul>
        {others.map((game) => (
          <li key={game.id}>
            <Row game={game} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

function FeaturedGame({ game: { id, players, board, last } }: { game: Featured }) {
  const { t } = useI18n()
  const [view, setView] = useState<BoardView | null>(null)
  const { size } = board
  useEffect(() => view?.setView(wholeBoard(size)), [view, size])
  useEffect(() => {
    const { black, white } = board.stones()
    view?.setStones(black, white)
    view?.marks(last ? [{ point: last, kind: 'last' }] : [])
  }, [view, board, last])
  const { black, white } = players
  return (
    <button
      type="button"
      className={styles['featured']}
      aria-label={t('Смотреть партию: {a} и {b}', { a: black.username, b: white.username })}
      onClick={() => watch(id)}
    >
      <PlainBoard ref={setView} className={styles['board']} pad={24} />
      <span>
        <b>{black.username}</b> {rankText(black.rank)}
        <i />
        <b>{white.username}</b> {rankText(white.rank)}
      </span>
    </button>
  )
}

function Row({ game: { id, black, white, width, move_number: k } }: { game: LiveGame }) {
  const { t } = useI18n()
  const player = (color: 'B' | 'W', { username, rank }: OgsPlayer) => (
    <span className={styles['player']}>
      <StoneDot color={color} />
      <b>{username}</b>
      <small>{rankText(rank)}</small>
    </span>
  )
  return (
    <button type="button" className={styles['row']} onClick={() => watch(id)}>
      {player('B', black)}
      {player('W', white)}
      <em>
        {`${width}×${width}`}
        <small>{t('ход {k}', { k })}</small>
      </em>
    </button>
  )
}
