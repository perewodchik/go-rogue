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
  /** Исходы последних партий, новые первыми. */
  last: boolean[]
  /** Сколько партий подряд с тем же исходом, что в самой новой. */
  streak: number
  /** Счёт по доскам, маленькие первыми. */
  boards: ({ n: number } & Score)[]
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
  const recent = games
    .filter(({ winner }) => winner)
    .slice(0, LAST)
    .map((game) => ({ n: game.n, isWon: game.winner === sideOf(game, name) }))
  if (!recent.length) return null
  const last = recent.map(({ isWon }) => isWon)
  const change = last.findIndex((isWon) => isWon !== last[0])
  const sizes = [...new Set(recent.map(({ n }) => n))].sort((a, b) => a - b)
  const { rank } = games[0]!.players[sideOf(games[0]!, name)]
  return {
    ...scoreOf(last),
    last,
    streak: change < 0 ? last.length : change,
    boards: sizes.map((n) => ({
      n,
      ...scoreOf(recent.filter((one) => one.n === n).map((one) => one.isWon)),
    })),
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
