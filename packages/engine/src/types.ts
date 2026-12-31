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
  /** Оценивает позицию и ходы локальной нейросетью KataGo прямо в браузере. */
  neural?: boolean
  /** Разброс выбора у нейросети: чем больше, тем чаще берёт спокойный или соседний по силе ход. */
  blur?: number
  /** С какой уверенности сети (0–1) ход виден всегда, несмотря на blur. Нет: почти только единственный. */
  alert?: number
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

export interface ReadRequest {
  board: Board
  toMove: Color
  komi: number
  /** Сколько ходов сравнить. 0: только земля и счёт. */
  width: number
  /** Искать ходы только на этих пунктах. */
  only?: readonly Point[] | undefined
  /** Один взгляд сети вместо двух: вдвое быстрее, но грубее. Для графика по всей партии. */
  isQuick?: boolean | undefined
}
/** Что видно в позиции. Всё с точки зрения чёрных. */
export interface Reading {
  /** На сколько очков впереди чёрные вместе с коми. Меньше нуля: впереди белые. */
  lead: number
  win: number
  /** Чей пункт в конце, от −1 (белые) до 1 (чёрные), по строкам доски. */
  owner: Float32Array
  /** Лучшие ходы того, чья очередь. lost: на сколько очков ход хуже первого. Пусто: пора пасовать. */
  moves: { point: Point; lost: number }[]
}

export interface Engine {
  /** Земля, счёт и лучшие ходы для разбора. */
  read(request: ReadRequest, signal?: AbortSignal): Promise<Reading>
  move(request: MoveRequest, signal?: AbortSignal): Promise<EngineMove>
  /** Мёртвые камни и счёт. */
  settle(board: Board, toMove: Color, playouts?: number, signal?: AbortSignal): Promise<Settled>
  /** Исход одинаков, кто бы ни ходил следующим. */
  calm(board: Board, playouts?: number, signal?: AbortSignal): Promise<boolean>
  /** Чей пункт в конце, от −1 (белые) до 1 (чёрные), по строкам доски. */
  ownership(board: Board, toMove: Color, playouts?: number, signal?: AbortSignal): Promise<Float32Array>
}

export type Random = () => number

/** Откуда движок берёт случайность и время. Проверки подставляют свои. */
export interface Surroundings {
  random: Random
  now(): number
  /** Сколько миллисекунд думать подряд, прежде чем отдать поток другим. */
  slice: number
  breathe(): Promise<void>
}

export interface Thought {
  move: number
  win: number
  visits: number
  candidates: { move: number; visits: number; win: number }[]
}
