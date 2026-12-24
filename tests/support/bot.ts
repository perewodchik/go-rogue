// Игрок для сценариев: читает запись незаконченной партии из браузера и выбирает ход движком прототипа.
import type { Page } from '@playwright/test'
import { nameOf, oldGo, type OldBoard } from './old-go.ts'

interface OpenGame {
  D: { n?: number; first?: boolean }
  ho: number
  log: { c: 'B' | 'W'; p: string | null }[]
}
const LETTERS = 'abcdefghijklmnopqrs'
const Go = oldGo(5)

export const openGame = (page: Page, id: string) =>
  page.evaluate<OpenGame | null, string>((id) => {
    const open = JSON.parse(localStorage.getItem('tropa.v1') ?? '{}').open ?? {}
    // Свободные партии лежат каждая под своим именем: free-mb3k2. В прототипе она одна, находка 1.
    const key = Object.keys(open).findLast((key) => key === id || (id === 'free' && key.startsWith('free-')))
    return key ? open[key] : null
  }, id)

export function boardOf(game: OpenGame): OldBoard {
  const board = new Go.Board(game.D.n ?? 9)
  if (game.ho > 1) for (const [x, y] of Go.handicap(board.n, game.ho)) board.a[board.i(x, y)] = 1
  for (const { c, p } of game.log)
    board.play(p ? board.i(LETTERS.indexOf(p[0]!), LETTERS.indexOf(p[1]!)) : -1, c === 'B' ? 1 : 2)
  return board
}

/** Ход, который снимает камень соперника, спасает свой или просто хороший. */
export async function strongMove(game: OpenGame | null, color: 1 | 2): Promise<string | null> {
  const board = game ? boardOf(game) : new Go.Board(9)
  const taken = board.cap[color]!
  for (const point of board.points()) {
    const next = board.copy()
    if (!board.a[point] && next.play(point, color) >= 0 && next.cap[color]! > taken)
      return nameOf(board, point)
  }
  const { m } = await Go.think(board, color, 0.5, { ...Go.STYLES['fumi']!, n: 4000 }, 1e9)
  return nameOf(board, m)
}
