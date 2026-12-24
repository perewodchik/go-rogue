import type { Board, Color, Point } from '@tropa/go'

/** Характер соперника: сколько вариантов просматривает и к каким ходам тянется. */
export interface Style {
  /** Предел по числу вариантов. */
  visits: number
  atari: number
  cut: number
  solid: number
  /** Как часто берёт не лучший ход, а один из соседних по силе. */
  slack: number
  /** Как охотно проверяет неизученные ходы. Больше: смотрит шире, но каждый ход видит хуже. */
  explore: number
  /** Доигрывает партии разумно, а не случайно: при том же числе вариантов заметно сильнее. */
  wise?: boolean
  /** Куда тянет в начале партии: больше нуля к центру, меньше нуля в углы. */
  height?: number
}

export interface MoveRequest {
  board: Board
  color: Color
  komi: number
  style: Style
  /** Предел по времени. */
  ms: number
}
export interface Candidate {
  point: Point
  visits: number
  win: number
}
export interface EngineMove {
  /** null: ходов нет, пас. */
  point: Point | null
  /** Шанс того, кто ходит. */
  win: number
  /** Сколько вариантов просмотрел. 0: думать не пришлось. */
  visits: number
  /** До пяти ходов, самые изученные первыми. */
  candidates: Candidate[]
}

export interface Settled {
  dead: Point[]
  black: number
  white: number
  /** Сколько пунктов остаётся спорными. */
  open: number
  /** Спорного почти нет, можно считать. */
  sure: boolean
}

export interface Engine {
  move(request: MoveRequest, signal?: AbortSignal): Promise<EngineMove>
  /** Мёртвые камни и счёт. */
  settle(board: Board, toMove: Color, playouts?: number, signal?: AbortSignal): Promise<Settled>
  /** Исход одинаков, кто бы ни ходил следующим. */
  calm(board: Board, playouts?: number, signal?: AbortSignal): Promise<boolean>
  /** Чей пункт в конце, от −1 (белые) до 1 (чёрные), по строкам доски. */
  ownership(board: Board, toMove: Color, playouts?: number, signal?: AbortSignal): Promise<Float32Array>
}

export type Random = () => number
