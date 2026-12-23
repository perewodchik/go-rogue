import type { Point } from './types.ts'

const LETTERS = 'abcdefghijklmnopqrs'

export const pointAt = (x: number, y: number): Point => LETTERS[x]! + LETTERS[y]!
export const coordsOf = (point: Point): [x: number, y: number] => [
  LETTERS.indexOf(point[0]!),
  LETTERS.indexOf(point[1]!),
]

/** Проверяет чужие данные: запись из файла, запрос к серверу. */
export function isPoint(value: unknown, size: number): value is Point {
  if (typeof value !== 'string' || value.length !== 2) return false
  return coordsOf(value).every((at) => at >= 0 && at < size)
}
