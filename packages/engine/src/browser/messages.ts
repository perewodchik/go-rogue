// Чем обмениваются страница и поток движка.
import { Board, type Color, Grid, type Point } from '@tropa/go'
import type { EngineMove, Reading, Settled, Style } from '../types.ts'

export interface PackedBoard {
  size: number
  cells: Int8Array
  ko: number
  last: number
  recent: number[]
  captured: number[]
  passes: number
  moves: number
}
export type Job =
  | { call: 'move'; board: PackedBoard; color: Color; komi: number; style: Style; ms: number }
  | {
      call: 'read'
      board: PackedBoard
      toMove: Color
      komi: number
      width: number
      only?: readonly Point[] | undefined
      isQuick?: boolean | undefined
    }
  | { call: 'settle' | 'ownership'; board: PackedBoard; color: Color; playouts?: number }
  | { call: 'calm'; board: PackedBoard; playouts?: number }
export type Answer = EngineMove | Reading | Settled | boolean | Float32Array

export type ToWorker = { id: number; job: Job } | { cancel: number }
export type FromWorker = { id: number; answer: Answer } | { id: number; error: string }

export function pack({ grid }: Board): PackedBoard {
  const { size, cells, ko, last, recent, captured, passes, moves } = grid
  return { size, cells, ko, last, recent, captured, passes, moves }
}

export function unpack({ size, cells, ...rest }: PackedBoard): Board {
  return new Board(size, Object.assign(new Grid(size, cells), rest))
}
