// Счёт по кускам: сколько очков в каждом закрытом месте и что вышло всего.
import type { Board } from './board.ts'
import { colorOf } from './board.ts'
import { EMPTY } from './grid.ts'
import type { Color, Point } from './types.ts'

/** territory: пустые пункты и пленники, японский счёт. area: пустые пункты и камни, китайский. */
export type Counting = 'territory' | 'area'
/** Кусок одного цвета. Его пункты соединены по линиям. */
export interface Block {
  color: Color
  points: Point[]
}
export interface Sum {
  /** Пустые пункты. */
  land: number
  /** Живые камни на доске или пленники: смотря как считают. */
  more: number
  komi: number
  all: number
}

/** Мёртвые камни уже сняты. При счёте по площади в кусок входят и свои камни. */
export function blocksOf(board: Board, counting: Counting): Block[] {
  const { grid } = board
  const owner = grid.area()
  const isCounted = (at: number) => !!colorOf(owner[at]) && (counting === 'area' || grid.cells[at] === EMPTY)
  const seen = new Set<number>()
  const blocks: Block[] = []
  for (const start of grid.points()) {
    if (seen.has(start) || !isCounted(start)) continue
    const block = [start]
    seen.add(start)
    for (let k = 0; k < block.length; k++)
      for (const step of grid.around) {
        const next = block[k]! + step
        if (seen.has(next) || owner[next] !== owner[start] || !isCounted(next)) continue
        seen.add(next)
        block.push(next)
      }
    blocks.push({ color: colorOf(owner[start])!, points: board.names(block) })
  }
  return blocks
}

/** prisoners: сколько чужих камней снял каждый. Коми получают белые. */
export function sumUp(
  board: Board,
  counting: Counting,
  { prisoners, komi = 0 }: { prisoners: Record<Color, number>; komi?: number },
): Record<Color, Sum> {
  const blocks = blocksOf(board, counting)
  const of = (color: Color): Sum => {
    const points = blocks.filter((block) => block.color === color).flatMap((block) => block.points)
    const land = points.filter((point) => !board.at(point)).length
    const more = counting === 'area' ? points.length - land : prisoners[color]
    const extra = color === 'W' ? komi : 0
    return { land, more, komi: extra, all: land + more + extra }
  }
  return { B: of('B'), W: of('W') }
}
