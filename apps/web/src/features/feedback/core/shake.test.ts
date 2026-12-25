import { expect, test } from 'vitest'
import { shakeWatcher } from './shake.ts'

/** Рывки по x каждые 100 мс. Отвечает, сколько раз решили, что телефон потрясли. */
const count = (pushes: number[], step = 100) => {
  const isShake = shakeWatcher()
  return pushes.filter((x, i) => isShake([x, 0, 1], i * step)).length
}

test('потрясли туда и обратно', () => expect(count([18, -20, 19, -17])).toBe(1))
test('трясут долго: открываем один раз', () =>
  expect(count(Array.from({ length: 14 }, (_, i) => (i % 2 ? -20 : 20)))).toBe(1))
test('идут с телефоном в руке', () => expect(count([5, -6, 4, -5, 6, -4, 5, -6])).toBe(0))
test('уронили или стукнули один раз', () => expect(count([40, -25, 3, 1, 0])).toBe(0))
test('рывки с большими паузами', () => expect(count([20, -20, 20, -20, 20], 700)).toBe(0))
test('разгон в одну сторону', () => expect(count([15, 18, 20, 18, 15])).toBe(0))
