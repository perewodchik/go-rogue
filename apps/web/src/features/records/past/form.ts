// В какой форме игрок: по его последним партиям, не считая ничьих и незасчитанных.
import { type Color, otherColor } from '@tropa/go'
import type { RecordPlayer } from '@tropa/protocol'
import type { PastGame } from './past-game.ts'

const LAST = 20
export interface Score {
  won: number
  lost: number
}
export interface Form extends Score {
  /** Сколько партий подряд с тем же исходом, что в самой новой. */
  streak: number
  /** Самую новую партию выиграл. */
  isWinning: boolean
  /** Сила в самой новой партии. */
  rank?: RecordPlayer['rank']
}

export const sideOf = ({ players }: PastGame, name: string): Color =>
  players.W.name.toLowerCase() === name.toLowerCase() ? 'W' : 'B'

const scoreOf = (outcomes: boolean[]): Score => {
  const won = outcomes.filter(Boolean).length
  return { won, lost: outcomes.length - won }
}

/** null: говорить не о чем. */
export function formOf(games: readonly PastGame[], name: string): Form | null {
  const last = games
    .filter(({ winner }) => winner)
    .slice(0, LAST)
    .map((game) => game.winner === sideOf(game, name))
  if (!last.length) return null
  const change = last.indexOf(!last[0])
  const { rank } = games[0]!.players[sideOf(games[0]!, name)]
  return {
    ...scoreOf(last),
    isWinning: last[0]!,
    streak: change < 0 ? last.length : change,
    ...(rank !== undefined && { rank }),
  }
}

/** Счёт встреч с этим соперником. */
export function meetings(games: readonly PastGame[], name: string, foe: string): Score {
  const own = games.filter((game) => {
    const other = game.players[otherColor(sideOf(game, name))]
    return game.winner && other.name.toLowerCase() === foe.toLowerCase()
  })
  return scoreOf(own.map((game) => game.winner === sideOf(game, name)))
}
