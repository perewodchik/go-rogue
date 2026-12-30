import { expect, test } from 'vitest'
import { fit, type Known, rankOf, type Result } from './fit.ts'

const series = (one: string, two: string, wins: number, all: number): Result[] =>
  Array.from({ length: all }, (_, i) => (i < wins ? { won: one, lost: two } : { won: two, lost: one }))
const known: Record<string, Known> = {
  weak: { rating: 1000, deviation: 60 },
  strong: { rating: 1400, deviation: 60 },
}
const of = (results: Result[], id: string) => fit(known, results).find((player) => player.id === id)!

test('ранг считается по формуле OGS', () => {
  // GnuGo на 9×9: рейтинг 1053,6, на сайте 14 кю.
  expect(30 - rankOf(1053.6)).toBeCloseTo(13.9, 1)
  expect(rankOf(525)).toBe(0)
  expect(rankOf(-500)).toBe(rankOf(100))
})

test('поровну со знакомым: рейтинг как у него, больше партий, меньше погрешность', () => {
  const few = of(series('bot', 'weak', 10, 20), 'bot')
  const many = of(series('bot', 'weak', 100, 200), 'bot')
  expect(few.rating).toBeCloseTo(1000, -1)
  expect(many.deviation).toBeLessThan(few.deviation)
  // Точнее самого эталона не бывает.
  expect(many.deviation).toBeGreaterThan(60)
})

test('слабого меряют через соседа: 91 победа из 100 это 400 очков', () => {
  const results = [...series('bot', 'weak', 100, 200), ...series('bot', 'novice', 182, 200)]
  const gap = of(results, 'bot').rating - of(results, 'novice').rating
  expect(gap).toBeGreaterThan(370)
  expect(gap).toBeLessThan(430)
})

test('сухой счёт даёт конечное число и широкие границы', () => {
  const beaten = of(series('strong', 'novice', 20, 20), 'novice')
  expect(Number.isFinite(beaten.rating)).toBe(true)
  expect(beaten.rating).toBeLessThan(1000)
  expect(beaten.deviation).toBeGreaterThan(200)
})
