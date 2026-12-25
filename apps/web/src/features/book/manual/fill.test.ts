import { expect, it } from 'vitest'
import { fill, type Piece } from './fill.ts'

const make = (rest: number, look: Partial<Piece> = {}): Piece => ({
  rest,
  hasBoard: false,
  isGlued: false,
  ...look,
})
const lead = make(120)
const board = make(80, { hasBoard: true })
const words = make(80, { isGlued: true })
const [task, link] = [make(230), make(60)]
const lay = (pieces: Piece[], height = 600) => fill(pieces, { height, width: 420 })
const pagesOf = (pieces: Piece[], height?: number) => lay(pieces, height).map(({ page }) => page)

it('рисунок со словами стоит на одной странице и тянется до свободной высоты', () => {
  const placed = lay([lead, board, words, board, words])
  expect(placed.map(({ page }) => page)).toEqual([0, 0, 0, 1, 1])
  expect(placed[1]).toEqual({ page: 0, y: 134, board: 306 })
  expect(placed[3]).toEqual({ page: 1, y: 0, board: 408 })
})
it('ничего не вылезает за страницу: длинные слова идут дальше', () => {
  const pieces = [lead, board, ...Array<Piece>(9).fill(words), task, link]
  const placed = lay(pieces, 420)
  placed.forEach(({ y, board }, i) => expect(y + board + pieces[i]!.rest).toBeLessThanOrEqual(420))
})
it('последний разворот не остаётся с пустой страницей', () => {
  expect(pagesOf([lead, board, words, board, words, task, link]).at(-1)! % 2).toBe(1)
  expect(pagesOf([lead, board, words, board, words, board, words, task, link]).at(-1)! % 2).toBe(1)
})
it('заголовок не остаётся один', () => {
  expect(pagesOf([lead, board, words, link], 440).slice(0, 2)).toEqual([0, 0])
})
