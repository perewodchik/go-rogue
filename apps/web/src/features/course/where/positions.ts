// Позиции из партий людей. Цены и причины посчитал KataGo, собирает curriculum/where/build.ts.
import data from './positions.json' with { type: 'json' }

/** Что меняется, если сходить не туда. */
export interface Fact {
  /** lost: наши камни скорее всего погибнут. weak: им трудно. free: чужие камни окрепнут. */
  group?: { kind: 'lost' | 'weak' | 'free'; stones: string }
  /** В какой из девяти частей доски и сколько очков уходит сопернику. */
  area?: { part: number; points: number }
}
export interface Option {
  point: string
  loss: number
  isGood?: boolean
  /** Ответ соперника, а у лучшего хода: куда он пошёл бы, если уйти. */
  reply?: string
  fact?: Fact
  /** Второй верный ход: лучший из них. */
  best?: string
}
export interface Position {
  game: string
  setup: string
  answers: Option[]
}
export const WHERE = data as Record<string, Position[]>
