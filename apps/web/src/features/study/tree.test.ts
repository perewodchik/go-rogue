import { type Move, parseSgf, type Position } from '@tropa/go'
import { expect, test } from 'vitest'
import { besideOf, mapOf } from './map.ts'
import { pack, resume, sgfOf, unpack } from './pack.ts'
import {
  annotate,
  Boards,
  canCut,
  cut,
  follow,
  grow,
  isOver,
  isTouched,
  letter,
  pathTo,
  plant,
  ROOT,
  turnAt,
} from './tree.ts'

const EMPTY: Position = { size: 9, black: [], white: [] }
const line = (text: string): Move[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((move) => ({ color: move[0] as 'B' | 'W', point: move.slice(1) || null }))
const game = line('Bee Wce Bgc Wgg')
const words = (tree: ReturnType<typeof plant>, id: number) =>
  pathTo(tree, id).map((at) => tree.twigs[at]!.move!.color + (tree.twigs[at]!.move!.point ?? ''))

test('ветка растёт с любого хода, а тот же ход второй раз её не раздваивает', () => {
  const tree = plant(EMPTY, 'B', game)
  const one = grow(tree, 2, { color: 'B', point: 'cc' })
  expect(words(one.tree, one.at)).toEqual(['Bee', 'Wce', 'Bcc'])
  expect(turnAt(one.tree, one.at)).toBe('W')
  expect(grow(one.tree, 2, { color: 'B', point: 'cc' })).toEqual(one)
  expect(grow(one.tree, 2, game[2]!)).toEqual({ tree: one.tree, at: 3 })
  expect(isTouched(tree)).toBe(false)
  expect(isTouched(one.tree)).toBe(true)
})

test('стирают только своё: ходы партии и ветка, до которой партия дошла, остаются', () => {
  const tree = plant(EMPTY, 'B', game)
  const one = grow(tree, 2, { color: 'B', point: 'cc' })
  const two = grow(one.tree, one.at, { color: 'W', point: 'dd' })
  expect([1, 4, one.at, two.at].map((id) => canCut(two.tree, id))).toEqual([false, false, true, true])
  const cleared = cut(two.tree, one.at)
  expect(isTouched(cleared)).toBe(false)
  expect(cleared.twigs[2]!.kids).toEqual([3])
  // Соперник сходил туда, куда человек уже смотрел.
  const ahead = grow(tree, tree.tip, { color: 'B', point: 'cc' })
  const played = follow(ahead.tree, [...game, ...line('Bcc')])
  expect(played.tip).toBe(ahead.at)
  expect(canCut(played, ahead.at)).toBe(false)
})

test('ход в партии вернули: он стал веткой, а главной идёт новый', () => {
  const tree = follow(plant(EMPTY, 'B', game), line('Bee Wce Bcc'))
  expect(words(tree, tree.tip)).toEqual(['Bee', 'Wce', 'Bcc'])
  expect(tree.twigs[2]!.kids[0]).toBe(tree.tip)
  expect(tree.twigs[2]!.kids).toHaveLength(2)
})

test('доска узла помнит снятые камни и ко', () => {
  const setup: Position = { size: 9, black: ['ba', 'ab', 'cb', 'bc'], white: ['ca', 'db', 'cc'] }
  const tree = plant(setup, 'W', line('Wbb'))
  const board = new Boards().at(tree, tree.tip)
  expect(board.capturedBy('W')).toBe(1)
  expect(board.refusal('B', 'cb')).toBe('ko')
  expect(new Boards().at(tree, ROOT).at('cb')).toBe('B')
})

test('буквы идут по порядку, повторное нажатие убирает букву, её место занимает следующая', () => {
  let tree = plant(EMPTY, 'B', [])
  for (const point of ['aa', 'bb', 'cc', 'aa', 'dd']) tree = letter(tree, ROOT, point)
  expect(tree.twigs[ROOT]!.letters).toEqual({ bb: 'B', cc: 'C', dd: 'A' })
})

test('на карте ходы не накладываются, партия идёт верхней строкой', () => {
  let tree = plant(EMPTY, 'B', game)
  for (const [at, points] of [
    [1, 'aa ab ac'],
    [1, 'ba bb'],
    [3, 'ca cb cc cd'],
    [4, 'da'],
  ] as const) {
    let from: number = at
    for (const point of points.split(' ')) {
      const step = grow(tree, from, { color: turnAt(tree, from), point })
      tree = step.tree
      from = step.at
    }
  }
  const { spots, columns, rows } = mapOf(tree)
  const places = [...spots.values()].map(({ column, row }) => `${column}/${row}`)
  expect(new Set(places).size).toBe(tree.twigs.length)
  expect([0, 1, 2, 3, 4].map((id) => spots.get(id)!.row)).toEqual([0, 0, 0, 0, 0])
  expect(columns).toBe(8)
  expect(rows).toBeLessThanOrEqual(4)
  for (const { column, from } of spots.values()) if (from) expect(from.column).toBe(column - 1)
})

test('соседний вариант ищут на этом ходу или на ближайшей развилке позади', () => {
  const tree = plant(EMPTY, 'B', game)
  const one = grow(tree, 1, { color: 'W', point: 'cc' })
  const two = grow(one.tree, one.at, { color: 'B', point: 'dd' })
  expect(besideOf(two.tree, 4, 1)).toBe(one.at)
  expect(besideOf(two.tree, two.at, -1)).toBe(2)
  expect(besideOf(two.tree, two.at, 1)).toBeNull()
  expect(besideOf(tree, 4, 1)).toBeNull()
})

test('сохранённое дерево возвращается тем же, без стёртых веток', () => {
  const one = grow(plant(EMPTY, 'B', game), 2, { color: 'B', point: null })
  const two = grow(one.tree, 1, { color: 'W', point: 'cc' })
  const tree = letter(cut(two.tree, one.at), two.at, 'aa')
  const packed = JSON.parse(JSON.stringify(pack(tree, two.at))) as ReturnType<typeof pack>
  const back = unpack(packed, tree)!
  expect(words(back, packed.at)).toEqual(['Bee', 'Wcc'])
  expect(back.twigs[packed.at]!.letters).toEqual({ aa: 'A' })
  expect(words(back, back.tip)).toEqual(words(tree, tree.tip))
  expect(unpack({ ...packed, twigs: ['7:Baa'] }, tree)).toBeNull()
})

test('заметка сохраняется, уходит в SGF, а пустая стирается', () => {
  const tree = annotate(plant(EMPTY, 'B', game), 2, 'обе [стены] \\ слабые')
  expect(isTouched(tree)).toBe(true)
  const back = unpack(JSON.parse(JSON.stringify(pack(tree, 2))) as ReturnType<typeof pack>, tree)!
  expect(back.twigs[2]!.note).toBe('обе [стены] \\ слабые')
  expect(sgfOf(tree, null)).toContain('W[ce]C[обе [стены\\] \\\\ слабые];')
  expect(parseSgf(sgfOf(tree, null)).moves).toEqual(game)
  expect(isTouched(annotate(tree, 2, ' '))).toBe(false)
})

test('партия пошла дальше: ветки на месте. Под тем же именем новая партия: начинаем заново', () => {
  const long = [...game, ...line('Bac Wgi Bca Wia')]
  const { tree } = grow(plant(EMPTY, 'B', long), 2, { color: 'B', point: 'cc' })
  expect(isTouched(resume(tree, [...long, ...line('Bdd')]))).toBe(true)
  expect(isTouched(resume(tree, long.slice(0, 6)))).toBe(true)
  expect(isTouched(resume(tree, line('Bee')))).toBe(false)
  expect(isTouched(resume(tree, []))).toBe(false)
})

test('запись SGF: первой идёт партия, ветки в скобках, другая программа её прочитает', () => {
  const one = grow(plant({ ...EMPTY, black: ['cc'] }, 'W', line('Wee Bgg')), 1, { color: 'B', point: null })
  const text = sgfOf(letter(one.tree, one.at, 'aa'), 6.5)
  expect(text).toBe('(;GM[1]FF[4]CA[UTF-8]AP[Tropa]SZ[9]KM[6.5]AB[cc]PL[W];W[ee](;B[gg])(;B[]LB[aa:A]))')
  const { moves, komi, setup } = parseSgf(text)
  expect({ moves, komi, black: setup.black }).toEqual({ moves: line('Wee Bgg'), komi: 6.5, black: ['cc'] })
})

test('два паса подряд заканчивают партию, один или с ходом между ними нет', () => {
  const tree = plant(EMPTY, 'B', line('Bee W Bce W B'))
  expect([ROOT, 2, 3, 4, 5].map((id) => isOver(tree, id))).toEqual([false, false, false, false, true])
})
