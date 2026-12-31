// Доска, нарисованная буквами: X чёрные, O белые, точка пусто, * метка, строчная буква это надпись на пункте.
import { type Point, pointAt } from '@tropa/go'
import type { Diagram } from '../src/types.ts'
import { collected } from './collection.ts'
import type { Drawing } from './sources.ts'

export function readDrawing(drawing: Drawing): Diagram {
  const { text = '', problem, rows = [], size = rows.length, moves = [], territory, parts, count } = drawing
  if (problem) {
    const { size, black, white } = collected(problem)
    return { text, size, black, white, moves, labels: {}, marks: [] }
  }
  if (!size) throw new Error(`«${text}»: нет ни доски, ни размера`)
  const diagram: Diagram = { text, size, black: [], white: [], moves, labels: {}, marks: [] }
  if (territory) diagram.territory = true
  if (parts) diagram.parts = parts
  if (count) diagram.count = count
  rows.forEach((row, y) => {
    if (row.length !== size)
      throw new Error(`«${text}»: в строке ${y + 1} пунктов ${row.length}, а не ${size}`)
    ;[...row].forEach((sign, x) => put(diagram, sign, pointAt(x, y)))
  })
  return diagram
}

function put(diagram: Diagram, sign: string, point: Point): void {
  if (sign === 'X') diagram.black.push(point)
  else if (sign === 'O') diagram.white.push(point)
  else if (sign === '*') diagram.marks.push(point)
  else if (/[a-z]/.test(sign)) diagram.labels[point] = sign
  else if (sign !== '.') throw new Error(`«${diagram.text}»: непонятный знак ${sign}`)
}
