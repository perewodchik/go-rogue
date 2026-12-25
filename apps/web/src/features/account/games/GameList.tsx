// Список партий: маленькая доска, соперник, итог. Один и тот же на обзоре и в истории.
import { MiniBoard } from '@tropa/board'
import { pointAt, type Position } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { cx, Portrait, SignPortrait } from '@tropa/ui'
import type { ReactNode } from 'react'
import { faceOf, heroIds } from '../../../model/index.ts'
import { openGame, type Route } from '../../../nav/index.ts'
import { type GameEntry, lastPosition, outcome, personOf, rivalName, summary } from './entry.ts'
import styles from './GameList.module.css'
import { kindName } from './kinds.ts'

export interface GameListProps {
  games: readonly GameEntry[]
  /** Куда вернуться из просмотра. */
  back: Route
  /** Вместо пустого списка. */
  empty?: ReactNode
}
export function GameList({ games, back, empty }: GameListProps) {
  return (
    <ol className={styles['list']}>
      {games.length ? games.map((game) => <Row key={game.id} game={game} back={back} />) : empty}
    </ol>
  )
}

type RowProps = Pick<GameListProps, 'back'> & { game: GameEntry }
/** Нажимается вся строка. Ссылка на партию лежит внутри неё самой. */
function Row({ game, back }: RowProps) {
  return (
    <li>
      {game.rec ? (
        <button type="button" className={styles['row']} onClick={() => openGame(game.id, back)}>
          <About game={game} />
        </button>
      ) : (
        <div className={styles['row']}>
          <About game={game} />
        </div>
      )}
    </li>
  )
}

function About({ game }: { game: GameEntry }) {
  const i18n = useI18n()
  const { n, at, won, kind } = game
  const when = [n && `${n}×${n}`, at && i18n.date(at)].filter(Boolean).join(', ')
  return (
    <>
      <Picture game={game} />
      <span className={styles['what']}>
        <b>{rivalName(game, i18n)}</b>
        <small>{summary(game, i18n)}</small>
      </span>
      <span className={cx(styles['won'], won === true && styles['win'], won === false && styles['loss'])}>
        {outcome(game, i18n)}
      </span>
      <span className={styles['when']}>
        <i className={cx(styles['kind'], styles[kind])}>{kindName(kind, i18n)}</i>
        <small>{when}</small>
      </span>
    </>
  )
}

/** Доска видна целиком, даже если камни стоят в одном углу. */
const wholeOf = (position: Position) => ({
  ...position,
  marks: [pointAt(0, 0), pointAt(position.size - 1, position.size - 1)],
})
function Picture({ game }: { game: GameEntry }) {
  const position = lastPosition(game)
  return (
    <span className={cx(styles['shot'], !position && styles['none'])}>
      {position && <MiniBoard position={wholeOf(position)} size={76} />}
      <Face game={game} />
    </span>
  )
}
function Face({ game }: { game: GameEntry }) {
  const person = personOf(game)
  const hero = heroIds.find((id) => id === game.face)
  const className = styles['face']!
  if (person ?? hero) return <Portrait {...faceOf((person ?? hero)!)} className={className} />
  const sign = { sgf: 'SGF', ogs: 'OGS', fox: 'Fox' }[game.kind as string] ?? ''
  return <SignPortrait sign={sign} className={className} />
}
