import type { Color, Point } from '@tropa/go'

/** Позиция для сильной программы. */
export interface AdvicePosition {
  size: number
  black: Point[]
  white: Point[]
  turn: Color
  /** Сюда сейчас нельзя из-за ко. */
  ko: Point | null
  komi: number
}
export interface AdviceRequest {
  /** Пусто: только разбудить программу, чтобы первая подсказка не ждала. */
  positions: AdvicePosition[]
  /** Сколько вариантов просмотреть в каждой. */
  visits: number
}
export interface AdviceMove {
  /** null: пас. */
  point: Point | null
  visits: number
  /** Шанс того, кто ходит. */
  win: number
  /** На сколько очков впереди тот, кто ходит. */
  lead: number
}
export interface Advice {
  win: number
  lead: number
  /** Лучшие ходы, первый самый сильный. */
  moves: AdviceMove[]
}
/** null: сильной программы на сервере нет, приложение думает само. */
export interface AdviceAnswer {
  advice: Advice[] | null
}
