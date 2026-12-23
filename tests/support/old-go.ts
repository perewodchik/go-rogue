// Правила и движок прототипа в Node: часы стоят, случайные числа заданы.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { seededRandom } from './random.ts'

export interface OldBoard {
  n: number
  a: Int8Array
  ko: number
  last: number
  cap: number[]
  passes: number
  moves: number
  i(x: number, y: number): number
  xy(i: number): [number, number]
  copy(): OldBoard
  play(i: number, c: number): number
  points(): number[]
  area(): Int8Array
  group(i: number): { st: number[]; lib: Set<number> }
}
interface OldSettled {
  dead: number[]
  black: number
  white: number
  open: number
  sure: boolean
}
export interface OldGo {
  Board: new (n: number) => OldBoard
  STYLES: Record<string, { n: number }>
  think(b: OldBoard, c: number, komi: number, style: object, ms: number): Promise<OldMove>
  settle(b: OldBoard, c: number, n: number): OldSettled
  calm(b: OldBoard, n?: number): boolean
  ownership(b: OldBoard, c: number, n: number): Float32Array
  handicap(n: number, k: number): [number, number][]
  maxHandicap(n: number): number
}
interface OldMove {
  m: number
  win: number
  list: { m: number; n: number; win: number }[]
}

const LETTERS = 'abcdefghijklmnopqrs'
export const nameOf = (b: OldBoard, i: number) =>
  i < 0
    ? null
    : b
        .xy(i)
        .map((k) => LETTERS[k])
        .join('')
export const stones = (b: OldBoard) =>
  b
    .points()
    .map((i) => '.XO'[b.a[i]!])
    .join('')

export function oldGo(seed: number): OldGo {
  const file = resolve(import.meta.dirname, '../../design/concepts/tropa/js/core/go.js')
  const math = Object.create(Math, { random: { value: seededRandom(seed) } })
  const box: { Go?: OldGo } = {}
  new Function('window', 'Math', 'performance', 'MessageChannel', readFileSync(file, 'utf8'))(
    box,
    math,
    { now: () => 0 },
    undefined,
  )
  return box.Go!
}
