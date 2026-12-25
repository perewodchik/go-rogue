// Игрок для сценариев: читает запись незаконченной партии из браузера и выбирает ход движком приложения.
import type { Page } from '@playwright/test'
import { STYLES, think } from '../../packages/engine/src/index.ts'
import { Board, type Color, handicapPoints, sideOf } from '../../packages/go/src/index.ts'
import { seededRandom } from './random.ts'

interface OpenGame {
  D: { n?: number; first?: boolean }
  ho: number
  log: { c: Color; p: string | null }[]
}
const world = { random: seededRandom(5), now: () => 0, slice: 1e9, breathe: async () => {} }

export const openGame = (page: Page, id: string) =>
  page.evaluate<OpenGame | null, string>((id) => {
    const open = JSON.parse(localStorage.getItem('tropa.v1') ?? '{}').open ?? {}
    // Свободные партии лежат каждая под своим именем: free-mb3k2.
    const key = Object.keys(open).findLast((key) => key === id || (id === 'free' && key.startsWith('free-')))
    return key ? open[key] : null
  }, id)

export function boardOf({ D: { n = 9 }, ho, log }: OpenGame): Board {
  const board = Board.from({ size: n, black: ho > 1 ? handicapPoints(n, ho) : [], white: [] })
  for (const { c, p } of log) board.play({ color: c, point: p })
  return board
}

/** Ход, который снимает камень соперника, или просто хороший. */
export async function strongMove(game: OpenGame | null, color: Color): Promise<string | null> {
  const board = game ? boardOf(game) : new Board(9)
  for (const at of board.grid.points()) {
    const point = board.pointOf(at)!
    if (board.at(point)) continue
    const played = board.copy().play({ color, point })
    if (played.ok && played.captured.length) return point
  }
  const terms = { komi: 0.5, style: { ...STYLES.fumi, visits: 4000 }, ms: 1e9 }
  const { move } = await think(board.grid, sideOf(color), terms, world)
  return board.pointOf(move)
}
