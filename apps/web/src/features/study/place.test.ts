import { expect, test } from 'vitest'
import {
  aimAt,
  edgesOf,
  foldedBox,
  foldUnder,
  type Layout,
  layoutOf,
  letsGo,
  moveTo,
  type Place,
  settle,
  sheetLayout,
  sheetShift,
  START,
  stretch,
} from './place.ts'

const ROOM = { width: 1366, height: 900 }
const RATIO = 1.05
/** Сколько в окне места, которое не заняли ни доска, ни кнопки. */
function spare({ box, board, parts, isWide }: Layout): [number, number] {
  const { head, status, moves, tabs, part, gap, pad } = parts
  const panel = status + moves + tabs + part + gap * 3
  return isWide
    ? [box.width - board.width - pad * 2 - 16 - 360, box.height - head - pad - Math.max(board.height, panel)]
    : [box.width - board.width - pad * 2, box.height - head - board.height - gap - panel - pad]
}

test('окно облегает доску и кнопки и целиком стоит на экране, какой бы он ни был', () => {
  for (const [width, height] of [
    [1366, 900],
    [1366, 650],
    [1920, 1000],
    [844, 390],
    [934, 897],
    [1024, 768],
  ] as const)
    for (const ratio of [0.6, 1.05, 1.6])
      for (const side of [100, 380, 900]) {
        const room = { width, height }
        const layout = layoutOf({ ...START, side }, room, ratio)
        const { box } = layout
        expect(spare(layout)).toEqual([0, 0])
        expect(box.x).toBeGreaterThanOrEqual(8)
        expect(box.y).toBeGreaterThanOrEqual(8)
        expect(box.x + box.width).toBeLessThanOrEqual(width - 8)
        expect(box.y + box.height).toBeLessThanOrEqual(height - 8)
        const full = layoutOf({ ...START, mode: 'full' }, room, ratio).box
        expect([full.x >= 0, full.y >= 0]).toEqual([true, true])
      }
})

test('на низком экране кнопки встают справа, на высоком под доской', () => {
  expect(layoutOf(START, ROOM, RATIO).isWide).toBe(false)
  expect(layoutOf(START, { width: 1366, height: 650 }, RATIO).isWide).toBe(true)
})

test('рядом с краем окно прилипает к полю, дальше стоит, где отпустили, за экран не уходит', () => {
  const box = { x: 300, y: 80, width: 400, height: 700 }
  const at = (x: number, y: number) => {
    const { x: left, y: top } = settle({ ...box, x, y }, ROOM)
    return [left, top]
  }
  expect(at(300, 80)).toEqual([300, 80])
  expect(at(40, 20)).toEqual([16, 16])
  expect(at(-900, 5000)).toEqual([16, 184])
  expect(at(930, 170)).toEqual([950, 184])
})

test('указатель у края экрана: колонка, крупный вид или полоска', () => {
  expect([aimAt(5, 400, ROOM), aimAt(1360, 400, ROOM)]).toEqual(['left', 'right'])
  expect([aimAt(600, 2, ROOM), aimAt(600, 895, ROOM), aimAt(600, 400, ROOM)]).toEqual(['full', 'fold', null])
  // Колонка здесь не поместится.
  expect(aimAt(5, 300, { width: 844, height: 390 })).toBe(null)
})

test('полоска ложится под окно, а потом стоит, где её оставили', () => {
  const under = foldUnder({ x: 900, y: 100, width: 404, height: 700 }, ROOM)
  expect(foldedBox(under, ROOM)).toEqual({ x: 952, y: 848, width: 300, height: 44 })
  expect(foldedBox({ x: 400, y: 300 }, ROOM)).toMatchObject({ x: 400, y: 300 })
  expect(foldedBox({ x: 5000, y: -90 }, ROOM)).toMatchObject({ x: 1058, y: 8 })
})

test('в руке окно не меняет размер, а большое может уйти за край экрана', () => {
  for (const mode of ['float', 'left', 'right', 'full'] as const) {
    const place: Place = { ...START, mode }
    const before = layoutOf(place, ROOM, RATIO).box
    const moved = moveTo(place, { x: before.x - 100, y: before.y }, ROOM, RATIO)
    const { box } = layoutOf(moved, ROOM, RATIO)
    expect([box.width, box.height]).toEqual([before.width, before.height])
  }
  const full: Place = { ...START, mode: 'full' }
  const at = (x: number, y: number) => moveTo(full, { x, y }, ROOM, RATIO).at!
  const { width, y } = layoutOf(full, ROOM, RATIO).box
  expect(at(-9000, y + 20)).toEqual({ x: 200 - width, y })
  expect(at(9000, 9000)).toEqual({ x: 1166, y: 852 })
  expect(at(20, 300)).toEqual({ x: 8, y: 300 })
  // Отодвинутую колонку тянут за любой бок, другой бок стоит.
  const column = moveTo({ ...START, mode: 'right' }, { x: 500, y: 8 }, ROOM, RATIO)
  expect(edgesOf(column, ROOM)).toEqual(['e', 'w'])
  const before = layoutOf(column, ROOM, RATIO).box
  const wider = layoutOf(stretch(column, 'w', -30, 0, ROOM, RATIO), ROOM, RATIO).box
  expect([wider.width, wider.x]).toEqual([before.width + 30, before.x - 30])
})

test('за край растёт доска, а противоположный край стоит на месте', () => {
  const place: Place = { mode: 'float', x: 500, y: 60, side: 380 }
  const before = layoutOf(place, ROOM, RATIO).box
  const wider = layoutOf(stretch(place, 'w', -40, 0, ROOM, RATIO), ROOM, RATIO).box
  expect([wider.width - before.width, wider.x + wider.width]).toEqual([40, before.x + before.width])
  const higher = layoutOf(stretch(place, 'ne', 0, -30, ROOM, RATIO), ROOM, RATIO).box
  expect(Math.abs(higher.y + higher.height - before.y - before.height)).toBeLessThanOrEqual(1)
  expect(higher.width).toBeGreaterThan(before.width)
  // Меньше, чем нужно пальцу, и больше экрана не бывает.
  expect(stretch(place, 'se', -2000, -2000, ROOM, RATIO).side).toBe(344)
  expect(layoutOf(stretch(place, 'se', 5000, 5000, ROOM, RATIO), ROOM, RATIO).box.height).toBeLessThanOrEqual(
    868,
  )
  expect(edgesOf({ ...place, mode: 'right' }, ROOM)).toEqual(['w'])
  expect(edgesOf({ ...place, mode: 'full' }, ROOM)).toEqual([])
})

test('шторка ровно по содержимому и влезает в экран, вниз её смахивают', () => {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [360, 640],
    [740, 360],
  ] as const) {
    const { box, board } = sheetLayout({ width, height }, RATIO)
    expect(box.y).toBeGreaterThanOrEqual(12)
    expect(box.y + box.height).toBe(height)
    expect(board.width).toBeLessThanOrEqual(width - 16)
  }
  expect(sheetShift(50)).toBe(50)
  expect(sheetShift(-100)).toBe(-16)
  expect([letsGo(300, 0, 700), letsGo(60, 1, 700), letsGo(60, 0.1, 700), letsGo(10, 3, 700)]).toEqual([
    true,
    true,
    false,
    false,
  ])
})
