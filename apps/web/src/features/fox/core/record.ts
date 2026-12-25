// Законченная партия с Fox: как её пролистать и записать в историю.
import { otherColor } from '@tropa/go'
import type { FoxGame, FoxPlayer, RecordPlayer } from '@tropa/protocol'
import { addGame, foxRank } from '../../../model/index.ts'
import type { Replay } from '../../../nav/index.ts'
import { resultWords } from './words.ts'

const recordPlayer = ({ name, grade }: FoxPlayer): RecordPlayer => {
  const rank = foxRank(grade)
  return { name, ...(rank !== undefined && { rank }) }
}

export function toReplay(game: FoxGame): Replay {
  const { n, setup, moves, komi, players, me } = game
  return {
    setup: { size: n, black: setup.b, white: setup.w },
    moves: moves.map(({ c, p }) => ({ color: c, point: p })),
    komi,
    players: { B: recordPlayer(players.B), W: recordPlayer(players.W) },
    me,
    result: resultWords(game),
    date: '',
  }
}

/** Вторая запись той же партии новой строки не заводит. Незасчитанные не храним. */
export function rememberFoxGame(game: FoxGame): void {
  const { id, n, me, komi, setup, moves, players, result, ended } = game
  if (!result || result.by === 'void') return
  addGame({
    kind: 'fox',
    who: players[otherColor(me)].name,
    won: result.winner && result.winner === me,
    sum: resultWords(game),
    n,
    me,
    at: ended,
    id: `fox-${id}`,
    rec: {
      komi,
      me,
      setup,
      log: moves.map(({ c, p }) => [c, p]),
      black: recordPlayer(players.B),
      white: recordPlayer(players.W),
    },
  })
}
