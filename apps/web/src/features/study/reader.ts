// Что думает о позиции компьютер. Движок свой: сопернику за столом он не мешает.
import type { Reading } from '@tropa/engine'
import { type View, wholeBoard } from '@tropa/board'
import { type Board, type Color, pointAt } from '@tropa/go'
import { newEngine } from '../../model/index.ts'

let engine: ReturnType<typeof newEngine> | undefined
/** Не загрузился: в следующий раз попробуем снова. */
const readingEngine = () =>
  (engine ??= newEngine().catch((error: unknown) => {
    engine = undefined
    throw error
  }))

/** Сколько ходов сравнить. */
const WIDTH = 4
/** Обычное коми: у рисунка своего нет, а сети оно нужно. */
const USUAL_KOMI = 6.5

export interface Position {
  board: Board
  toMove: Color
  komi: number | null
  view: View
}
export async function readPosition(
  { board, toMove, komi, view }: Position,
  how: { hasMoves: boolean; isQuick?: boolean },
  signal: AbortSignal,
): Promise<Reading> {
  const judge = await readingEngine()
  const only = isWhole(view) ? undefined : pointsOf(view)
  const width = how.hasMoves ? WIDTH : 0
  const { isQuick } = how
  const seen = await judge.read({ board, toMove, komi: komi ?? USUAL_KOMI, width, only, isQuick }, signal)
  return komi === null ? { ...seen, lead: seen.lead + USUAL_KOMI } : seen
}

export function isWhole(view: View): boolean {
  const { x1, y1 } = wholeBoard(view.size)
  return view.x0 <= 0 && view.y0 <= 0 && view.x1 >= x1 && view.y1 >= y1
}
const pointsOf = ({ x0, y0, x1, y1 }: View) =>
  Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i).flatMap((x) =>
    Array.from({ length: y1 - y0 + 1 }, (_, i) => pointAt(x, y0 + i)),
  )
