// Свой движок панели: считает рядом и не отнимает времени у соперника.
import type { Color, Point } from '@tropa/go'
import { type Board, otherColor, score, type Score } from '@tropa/go'
import { DEEP, type EngineMove } from '@tropa/engine'
import { useEffect, useState } from 'react'
import { newEngine } from '../../../model/index.ts'

let engine: ReturnType<typeof newEngine> | undefined
const own = () => (engine ??= newEngine())

export interface Estimate {
  /** На сколько впереди чёрные: среднее для хода чёрных и хода белых. */
  lead: number
  score: Score
  dead: Point[]
  /** Сколько пунктов спорные и можно ли уже считать. */
  open: number
  sure: boolean
  /** Чьей станет земля. */
  land: Record<Color, Point[]>
}
export interface Position {
  board: Board
  turn: Color
  komi: number
}

/** Мера, с которой пункт показываем чьим-то. */
const OWNED = 0.4

async function estimate({ board, turn, komi }: Position, signal: AbortSignal): Promise<Estimate> {
  const judge = await own()
  const [now, then, owner] = await Promise.all([
    judge.settle(board, turn, 300, signal),
    judge.settle(board, otherColor(turn), 300, signal),
    judge.ownership(board, turn, 300, signal),
  ])
  const points = board.points()
  const { dead, open, sure } = now
  const gone = new Set(dead)
  const free = (point: Point) => !board.at(point) || gone.has(point)
  return {
    lead: (now.black - now.white + then.black - then.white) / 2 - komi,
    score: score(board, dead, komi),
    dead,
    open,
    sure,
    land: {
      B: points.filter((point, i) => owner[i]! > OWNED && free(point)),
      W: points.filter((point, i) => owner[i]! < -OWNED && free(point)),
    },
  }
}
const search = async ({ board, turn, komi }: Position, ms: number, signal: AbortSignal) =>
  (await own()).move({ board, color: turn, komi, style: DEEP, ms }, signal)

/** Считает заново, когда позиция сменилась. null: ещё считает или выключено. */
function useThought<T>(
  position: Position | null,
  key: string,
  think: (position: Position, signal: AbortSignal) => Promise<T>,
): T | null {
  const [found, setFound] = useState<{ key: string; value: T } | null>(null)
  useEffect(() => {
    if (!position) return
    const stop = new AbortController()
    think({ ...position, board: position.board.copy() }, stop.signal).then(
      (value) => setFound({ key, value }),
      (error: unknown) => stop.signal.aborted || reportError(error),
    )
    return () => stop.abort()
    // Доска меняется на месте, поэтому следим за позицией, а не за объектом.
  }, [key])
  return position && found?.key === key ? found.value : null
}

const keyOf = (position: Position | null): string =>
  position
    ? `${position.turn} ${position.board.ko} ${position.komi} ${position.board.grid.cells.join('')}`
    : ''

export const useEstimate = (position: Position | null): Estimate | null =>
  useThought(position, keyOf(position), estimate)
export const useBestMoves = (position: Position | null, ms: number): EngineMove | null =>
  useThought(position, position ? `${ms} ${keyOf(position)}` : '', (now, signal) => search(now, ms, signal))
