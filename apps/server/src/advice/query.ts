// Позиция на языке KataGo и ответ обратно на наш.
import { coordsOf, type Point, pointAt } from '@tropa/go'
import type { Advice, AdvicePosition } from '@tropa/protocol'

const LETTERS = 'ABCDEFGHJKLMNOPQRST'
const MOST_MOVES = 5

interface MoveInfo {
  move: string
  visits: number
  winrate: number
  scoreLead: number
}
export interface Answer {
  id?: string
  error?: string
  moveInfos?: MoveInfo[]
  rootInfo?: { winrate: number; scoreLead: number }
}

export const toGtp = (point: Point, size: number): string => {
  const [x, y] = coordsOf(point)
  return `${LETTERS[x]}${size - y}`
}
/** null: пас. */
export const fromGtp = (move: string, size: number): Point | null =>
  move === 'pass' ? null : pointAt(LETTERS.indexOf(move[0]!), size - Number(move.slice(1)))

export function queryOf(id: string, position: AdvicePosition, visits: number) {
  const { size, black, white, turn, ko, komi } = position
  return {
    id,
    boardXSize: size,
    boardYSize: size,
    initialStones: [
      ...black.map((point) => ['B', toGtp(point, size)]),
      ...white.map((point) => ['W', toGtp(point, size)]),
    ],
    initialPlayer: turn,
    moves: [],
    komi,
    // Как считает «Тропа»: территория вместе с камнями, за фору никто ничего не получает.
    rules: {
      ko: 'SIMPLE',
      scoring: 'AREA',
      tax: 'NONE',
      suicide: false,
      hasButton: false,
      whiteHandicapBonus: '0',
      friendlyPassOk: true,
    },
    maxVisits: visits,
    // Прошлого хода в вопросе нет, поэтому о запрете ко говорим отдельно.
    ...(ko && { avoidMoves: [{ player: turn, moves: [toGtp(ko, size)], untilDepth: 1 }] }),
  }
}

export function toAdvice({ moveInfos, rootInfo }: Answer, size: number): Advice {
  const moves = moveInfos!.slice(0, MOST_MOVES).map(({ move, visits, winrate, scoreLead }) => ({
    point: fromGtp(move, size),
    visits,
    win: round(winrate),
    lead: round(scoreLead),
  }))
  const { winrate, scoreLead } = rootInfo!
  return { win: round(winrate), lead: round(scoreLead), moves }
}
const round = (value: number): number => Math.round(value * 1000) / 1000
