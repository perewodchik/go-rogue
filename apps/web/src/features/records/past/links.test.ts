import { expect, test } from 'vitest'
import { foxKomi, gameIn, isOddLink } from './links.ts'

test('номер партии из ссылки, а ник остаётся ником', () => {
  expect(gameIn('ogs', 'https://online-go.com/game/93712776')).toBe('93712776')
  expect(gameIn('ogs', 'online-go.com/game/view/12')).toBe('12')
  expect(gameIn('fox', 'https://h5.foxwq.com/txwqshare/index.html?chessid=1759&x=1')).toBe('1759')
  // Ники из одних цифр бывают.
  expect(gameIn('ogs', '13688130203')).toBeNull()
  expect(isOddLink('13688130203')).toBe(false)
  expect(isOddLink('https://online-go.com/player/1')).toBe(true)
})

test('коми Fox в обычных очках', () => {
  expect([3.75, 3.25, 6.5, 0, null].map(foxKomi)).toEqual([7.5, 6.5, 6.5, 0, null])
})
