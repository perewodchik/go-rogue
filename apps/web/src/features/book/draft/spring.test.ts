import { expect, test } from 'vitest'
import { nextSpring, type Spring } from './spring.ts'

const run = (from: Spring, frames: number, seconds: number) =>
  Array.from({ length: frames }).reduce<Spring>((now) => nextSpring(now, seconds), from)

test('Лист ложится на место и не проскакивает его', () => {
  let now: Spring = { at: 1, speed: 0 }
  for (let i = 0; i < 120; i++) {
    const next = nextSpring(now, 1 / 60)
    expect(next.at).toBeLessThan(now.at)
    expect(next.at).toBeGreaterThan(0)
    now = next
  }
  expect(now.at).toBeCloseTo(0, 3)
})

test('На экране 120 Гц лист там же, где на экране 60 Гц', () => {
  const from = { at: 0.7, speed: -2 }
  expect(run(from, 20, 1 / 120).at).toBeCloseTo(run(from, 10, 1 / 60).at, 9)
})
