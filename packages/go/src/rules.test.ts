import { describe, expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { Board, handicapPoints, maxHandicap, replay, sideOf, type Color } from './index.ts'

interface GameSample {
  size: number
  log: string
  checks: { after: number; stones: string; area: string; ko: string | null; captured: [number, number] }[]
}
const signs = (cells: Int8Array, board: Board) =>
  board.grid
    .points()
    .map((at) => '.XO'[cells[at]!])
    .join('')

describe('правила совпадают с прототипом', () => {
  test.each(readGolden<GameSample[]>('rules').map((game, i) => ({ i, ...game })))(
    'случайная партия $i на доске $size',
    ({ size, log, checks }) => {
      const board = new Board(size)
      const marks = new Map(checks.map((check) => [check.after, check]))
      log.split(' ').forEach((entry, i) => {
        const [, color, point, result] = /^([BW])([a-s]{2})?(-?\d+)$/.exec(entry)!
        const played = board.play({ color: color as Color, point: point ?? null })
        expect(played.ok ? played.captured.length : -1, `ход ${i + 1}: ${entry}`).toBe(Number(result))
        const check = marks.get(i + 1)
        if (!check) return
        expect(signs(board.grid.cells, board)).toBe(check.stones)
        expect(signs(board.grid.area(), board)).toBe(check.area)
        expect(board.ko).toBe(check.ko)
        expect([board.capturedBy('B'), board.capturedBy('W')]).toEqual(check.captured)
      })
    },
  )

  test.each(readGolden<{ size: number; count: number; max: number; points: string[] }[]>('handicap'))(
    'фора $count на доске $size',
    ({ size, count, max, points }) => {
      expect(maxHandicap(size)).toBe(max)
      expect(handicapPoints(size, count)).toEqual(points)
    },
  )
})

describe('доска', () => {
  const position = { size: 5, black: ['ba', 'ab', 'cb', 'bc'], white: ['ca', 'db', 'cc'] }

  test('называет причину запрета', () => {
    const board = Board.from(position)
    expect(board.refusal('W', 'ba')).toBe('taken')
    expect(board.play({ color: 'W', point: 'bb' })).toEqual({ ok: true, captured: ['cb'] })
    expect(board.refusal('B', 'cb')).toBe('ko')
    expect(Board.from({ size: 5, black: ['ba', 'ab'], white: [] }).refusal('W', 'aa')).toBe('suicide')
  })

  test('пас снимает запрет ко и считается', () => {
    const board = replay(position, [
      { color: 'W', point: 'bb' },
      { color: 'B', point: null },
      { color: 'W', point: null },
    ])
    expect(board.ko).toBeNull()
    expect(board.passes).toBe(2)
    expect(board.moves).toBe(3)
  })

  test('ход из чужой записи встаёт в любом случае', () => {
    const board = Board.from({ size: 5, black: ['ba', 'ab'], white: [] })
    board.force({ color: 'W', point: 'aa' })
    expect(board.at('aa')).toBe('W')
    board.force({ color: 'B', point: null })
    expect([board.moves, board.passes]).toEqual([2, 1])
  })

  test('копия живёт отдельно', () => {
    const board = Board.from(position)
    const copy = board.copy()
    copy.play({ color: 'W', point: 'bb' })
    expect(board.at('cb')).toBe('B')
    expect(board.capturedBy('W')).toBe(0)
  })

  test('группа и дыхания', () => {
    const board = Board.from({ size: 5, black: ['aa', 'ba'], white: ['ab'] })
    expect(board.group('aa')).toEqual(['aa', 'ba'])
    expect(board.liberties('aa').sort()).toEqual(['bb', 'ca'])
    expect(board.grid.liberties(board.indexOf('aa'), 1)).toBe(1)
    expect(board.grid.play(board.indexOf('ca'), sideOf('B'))).toBe(0)
  })
})
