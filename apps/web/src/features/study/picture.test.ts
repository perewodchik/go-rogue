import type { Mark } from '@tropa/board'
import { Board, pointAt } from '@tropa/go'
import { expect, test } from 'vitest'
import { apart, finalLead, landOf } from './picture.ts'

/** Доска 7×7: слева семь белых камней в чужой земле, остальное решает share. */
const board = Board.from({ size: 7, black: ['ca'], white: ['aa', 'ba'] })
const reading = (shares: Record<string, number>) => ({
  ...{ lead: 0, win: 0.5, moves: [] },
  owner: Float32Array.from({ length: 49 }, (_, i) => shares[pointAt(i % 7, Math.floor(i / 7))] ?? 0),
})
const number = (point: string, text: string): Mark => ({ point, kind: 'text', text })

test('номер и земля не ложатся друг на друга: у мёртвого камня нет номера, под буквой нет земли', () => {
  const { owner, ...rest } = reading({ aa: 0.9, ba: 0.1, ca: 0.9, dd: 0.8, ee: 0.8 })
  const land = landOf({ owner, ...rest }, board, false)
  // Живой свой камень и камень с неясной судьбой землёй не помечены.
  expect([land.shares!.has('aa'), land.shares!.has('ba'), land.shares!.has('ca')]).toEqual([
    true,
    false,
    false,
  ])
  const picture = apart(
    [number('aa', '2'), number('ba', '4'), number('ca', '1'), number('dd', 'A')],
    land,
    board,
  )
  expect(picture.marks.map(({ point }) => point)).toEqual(['ba', 'ca', 'dd'])
  expect([picture.land!.shares!.has('aa'), picture.land!.shares!.has('dd')]).toEqual([true, false])
  expect(picture.land!.shares!.has('ee')).toBe(true)
})

test('последний ход виден и на мёртвом камне, а без земли все номера на месте', () => {
  const land = landOf(reading({ aa: 0.9 }), board, false)
  const last: Mark = { point: 'aa', kind: 'last' }
  const picture = apart([last], land, board)
  expect([picture.marks, picture.land!.shares!.has('aa')]).toEqual([[last], false])
  expect(apart([number('aa', '2')], null, board).marks).toHaveLength(1)
})

test('счёт конченной партии: каждый пункт целиком чей-то, спорные ничьи, коми у белых', () => {
  expect(finalLead(reading({ aa: 0.9, bb: 0.7, cc: -0.95, dd: 0.1 }), 6.5)).toBe(-5.5)
})
