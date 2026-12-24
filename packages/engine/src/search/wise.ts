// Разумное доигрывание: спасает и ловит группы в атари, отвечает рядом с последним ходом по форме
// и почти не ставит свои камни под снятие. Исходы получаются точнее, чем у случайных ходов.
import { EMPTY, NOWHERE, otherSide, type Side } from '@tropa/go'
import type { Random } from '../types.ts'
import type { Field } from './field.ts'
import { isEye } from './playout.ts'
import { knownShapes, shapeCode } from './shapes.ts'

const CATCH = 0.9
const RESCUE = 0.8
const ANSWER = 0.9
/** Как часто отказывается от хода, после которого группу сразу снимут. Не всегда: иногда это тэсудзи. */
const CAREFUL = 0.7

const found = new Int16Array(16)

/** Доигрывает на месте. firstBy запоминает, кто первым сходил в каждый пункт. */
export function wisePlayout(field: Field, toMove: Side, random: Random, firstBy: Int8Array): void {
  let left = field.stride * field.stride * 2
  let passes = 0
  let side = toMove
  let before = NOWHERE
  while (left-- > 0 && passes < 2) {
    const { last } = field
    let move = urgentMove(field, side, random)
    if (move < 0 && random() < ANSWER) move = shapeMove(field, before, side, random)
    if (move < 0) move = anyMove(field, side, random)
    before = last
    if (move < 0) {
      field.pass()
      passes++
    } else {
      passes = 0
      field.play(move, side)
      firstBy[move] ||= side
    }
    side = otherSide(side)
  }
}

function urgentMove(field: Field, side: Side, random: Random): number {
  const { cells, around, last } = field
  if (last < 0) return NOWHERE
  const prey = field.lastLiberty(last)
  if (prey >= 0 && prey !== field.ko && random() < CATCH) return prey
  for (let k = 0; k < 4; k++) {
    const near = last + around[k]!
    if (cells[near] !== side) continue
    const escape = field.lastLiberty(near)
    if (escape < 0 || random() >= RESCUE) continue
    const counter = counterCapture(field, near, side)
    if (counter >= 0) return counter
    if (field.isLegal(escape, side) && !field.isDoomed(escape, side)) return escape
  }
  return NOWHERE
}

/** Спастись, сняв того, кто окружает. */
function counterCapture(field: Field, start: number, side: Side): number {
  const { cells, around, next } = field
  const foe = otherSide(side)
  let at = start
  do {
    for (let k = 0; k < 4; k++) {
      const near = at + around[k]!
      if (cells[near] !== foe) continue
      const prey = field.lastLiberty(near)
      if (prey >= 0 && prey !== field.ko) return prey
    }
    at = next[at]!
  } while (at !== start)
  return NOWHERE
}

/** Ход по знакомой форме рядом с одним из двух последних. */
function shapeMove(field: Field, before: number, side: Side, random: Random): number {
  const { cells, last, stride } = field
  const known = knownShapes()
  let count = 0
  for (let k = 0; k < 2; k++) {
    const center = k ? before : last
    if (center < 0) continue
    for (let row = center - stride; row <= center + stride; row += stride)
      for (let at = row - 1; at < row + 2; at++)
        if (cells[at] === EMPTY && known[shapeCode(cells, stride, at)]) found[count++] = at
  }
  while (count) {
    const pick = (random() * count) | 0
    const at = found[pick]!
    if (field.isLegal(at, side) && !field.isDoomed(at, side)) return at
    found[pick] = found[--count]!
  }
  return NOWHERE
}

function anyMove(field: Field, side: Side, random: Random): number {
  const { empties } = field
  let count = field.free
  while (count) {
    const pick = (random() * count) | 0
    const at = empties[pick]!
    const fits = !isEye(field, at, side) && field.isLegal(at, side)
    if (fits && !(field.isDoomed(at, side) && random() < CAREFUL)) return at
    field.swap(pick, --count)
  }
  return NOWHERE
}
