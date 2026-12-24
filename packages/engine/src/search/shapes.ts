// Формы 3×3, на которые принято отвечать: накрыть, разрезать, соединить, спуститься к краю.
// Так разумные доигрывания выбирают ход рядом с последним. Список известен по программам MoGo и Michi.
import { BLACK, EMPTY, WHITE } from '@tropa/go'

/**
 * По строкам, ход в середине. X и O разные цвета, точка пусто, пробел за краем доски,
 * ? что угодно, x что угодно кроме X, o что угодно кроме O.
 */
const SHAPES = [
  'XOX...???',
  'XO....?.?',
  'XO?X..x.?',
  '.O.X.....',
  'XO?O.o?o?',
  'XO?O.X???',
  '?X?O.Oooo',
  'OX?o.O???',
  'X.?O.?   ',
  'OX?X.O   ',
  '?X?x.O   ',
  '?XOx.x   ',
  '?OXX.O   ',
]
const FITS: Record<string, string> = { '?': '.XO ', x: '.O ', o: '.X ' }
const CELLS: Record<string, number> = { '.': EMPTY, X: BLACK, O: WHITE, ' ': 3 }
const SWAPPED: Record<string, string> = { X: 'O', O: 'X', x: 'o', o: 'x' }
/** Соседи середины в том порядке, в каком их складывает shapeCode. */
const RING = [0, 1, 2, 3, 5, 6, 7, 8]

const reorder = (shape: string, order: number[]) => order.map((from) => shape[from]).join('')
const turn = (shape: string) => reorder(shape, [6, 3, 0, 7, 4, 1, 8, 5, 2])
const mirror = (shape: string) => reorder(shape, [2, 1, 0, 5, 4, 3, 8, 7, 6])
const swapColors = (shape: string) => shape.replace(/[XO]/gi, (letter) => SWAPPED[letter]!)

function codesOf(shape: string): number[] {
  let codes = [0]
  for (const at of RING) {
    const letters = [...(FITS[shape[at]!] ?? shape[at]!)]
    codes = codes.flatMap((code) => letters.map((letter) => code * 4 + CELLS[letter]!))
  }
  return codes
}

function buildTable(): Uint8Array {
  const table = new Uint8Array(4 ** RING.length)
  for (let shape of SHAPES)
    for (let k = 0; k < 4; k++) {
      shape = turn(shape)
      for (const one of [shape, mirror(shape)])
        for (const code of [...codesOf(one), ...codesOf(swapColors(one))]) table[code] = 1
    }
  return table
}
let table: Uint8Array | null = null

/** 1 для знакомой формы. Таблица строится один раз, когда понадобится. */
export const knownShapes = (): Uint8Array => (table ??= buildTable())

/** Номер того, что стоит вокруг пункта. */
export function shapeCode(cells: Int8Array, stride: number, at: number): number {
  const up = at - stride
  const low = at + stride
  return (
    (cells[up - 1]! << 14) |
    (cells[up]! << 12) |
    (cells[up + 1]! << 10) |
    (cells[at - 1]! << 8) |
    (cells[at + 1]! << 6) |
    (cells[low - 1]! << 4) |
    (cells[low]! << 2) |
    cells[low + 1]!
  )
}
