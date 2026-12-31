// Доигранные партии, которые досчитывают на экзамене. Собирает curriculum/count/build.ts.
import { Board, type Color, type Counting, otherColor, type Point, pointAt, sumUp } from '@tropa/go'
import countData from './data/counts.json' with { type: 'json' }
import type { CountTask, Diagram, Reckoning } from './types.ts'

type Counted = CountTask & { position: Diagram }

/** На 9×9 тропа учит считать площадь, доски побольше считают территорией: там так быстрее. */
export const countingOf = ({ counting, position }: Counted): Counting =>
  counting ?? (position.size === 9 ? 'area' : 'territory')
/** На сколько можно ошибиться: на большой доске точнее и не считают. */
export const spareOf = ({ spare, position: { size } }: Counted): number =>
  spare ?? (size === 9 ? 2 : size === 13 ? 3 : 5)

/** Доска без мёртвых камней: они уходят в пленники. */
export function settled({ position, dead = [] }: Counted): { board: Board; known: Reckoning } {
  const board = Board.from(position)
  const { prisoners = { B: 0, W: 0 }, komi } = position.count ?? {}
  const all = { ...prisoners }
  for (const point of dead) all[otherColor(board.at(point)!)]++
  board.remove(dead)
  return { board, known: { prisoners: all, ...(komi !== undefined && { komi }) } }
}

/** Очки обеих сторон без коми. */
export function countedPoints(step: Counted): Record<Color, number> {
  const { board, known } = settled(step)
  const { B, W } = sumUp(board, countingOf(step), known)
  return { B: B.land + B.more, W: W.land + W.more }
}

/** Что нужно вписать: очки одной или обеих сторон либо разницу. */
export function askedPoints(step: Counted): Partial<Record<Color, number>> {
  const { side, lead } = step
  const points = countedPoints(step)
  if (lead) return { [lead]: points[lead] - points[otherColor(lead)] }
  return side ? { [side]: points[side] } : points
}

/** Мёртвые камни уже сняты и лежат среди пленников. */
export type CountedDiagram = Diagram & { count: Reckoning & { komi: number } }

interface CountData {
  /** Имя партии в собрании: по нему её можно найти снова. */
  game: string
  rows: string[]
  prisoners: Record<Color, number>
  komi: number
}

function toPosition({ rows, prisoners, komi }: CountData): CountedDiagram {
  const of = (sign: string): Point[] =>
    rows.flatMap((row, y) => [...row].flatMap((own, x) => (own === sign ? [pointAt(x, y)] : [])))
  return {
    text: '',
    size: rows.length,
    black: of('X'),
    white: of('O'),
    moves: [],
    labels: {},
    marks: [],
    count: { prisoners, komi },
  }
}

/** По районам. Нет района: считать всю доску там ещё не учили. */
export const examCounts: Record<string, CountedDiagram[]> = Object.fromEntries(
  Object.entries(countData as Record<string, CountData[]>).map(([id, list]) => [id, list.map(toPosition)]),
)
