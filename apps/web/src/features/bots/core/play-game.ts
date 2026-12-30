// Одна партия ботов от пустой доски до итога. Порядок тот же, что в packages/engine/check/strength.ts.
import type { Engine, Style } from '@tropa/engine'
import { Board, type Color, type Move, otherColor } from '@tropa/go'
import { KOMI } from './moves.ts'

/** Силу задаёт число вариантов. Время здесь только запас для очень медленных устройств. */
const LONGEST_THOUGHT = 60_000
/** До этого хода никто не сдаётся, а дольше последнего не играют. */
export const firstResign = (size: number): number => size * 4
const lastMove = (size: number): number => size * size * 1.6
const HOPELESS = 0.05

export interface Progress {
  moves: Move[]
  /** Шанс чёрных по мнению того, кто только что сходил. */
  chance: number
}
export interface Outcome {
  winner: Color
  /** Разница в очках. null: проигравший сдался. */
  margin: number | null
  moves: Move[]
}
interface Terms {
  size: number
  engine: Engine
  styles: Record<Color, Style>
  signal: AbortSignal
  /** Партия ждёт, пока ход покажут. */
  onMove(progress: Progress): Promise<void>
}

export async function playGame({ size, engine, styles, signal, onMove }: Terms): Promise<Outcome> {
  const board = new Board(size)
  const moves: Move[] = []
  let color: Color = 'B'
  let chance = 0.5
  while (board.passes < 2 && board.moves < lastMove(size)) {
    const request = { board, color, komi: KOMI, style: styles[color], ms: LONGEST_THOUGHT }
    const { point, win, visits } = await engine.move(request, signal)
    if (board.moves > firstResign(size) && win < HOPELESS)
      return { winner: otherColor(color), margin: null, moves }
    const move = { color, point }
    board.play(move)
    moves.push(move)
    // Ход без раздумий ничего не говорит о шансах.
    if (visits) chance = color === 'B' ? win : 1 - win
    await onMove({ moves: [...moves], chance })
    color = otherColor(color)
  }
  const { black, white } = await engine.settle(board, color, undefined, signal)
  const lead = black - white - KOMI
  return { winner: lead > 0 ? 'B' : 'W', margin: Math.abs(lead), moves }
}
