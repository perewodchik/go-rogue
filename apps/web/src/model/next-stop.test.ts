import { route } from '@tropa/content'
import { expect, test } from 'vitest'
import { nextStop, skipMark } from './next-stop.ts'
import { blank } from './saved/v1.ts'

/** Дорога пройдена до шага id, сам он ещё впереди. */
const before = (id: string | null, done: string[] = [], read: string[] = []) => {
  const until = id ? route.findIndex((step) => step.id === id) : route.length
  const marks = (list: string[]) => Object.fromEntries(list.map((one) => [one, 1 as const]))
  return {
    ...blank(),
    done: marks([...route.slice(0, until).map((step) => step.id), ...done]),
    read: marks(read),
  }
}
/** Коротко: шаг дороги или остановка ветки. */
function offered(...args: Parameters<typeof before>) {
  const next = nextStop(before(...args))
  if (!next) return null
  return next.kind === 'step' ? next.step.id : next.stop
}

test('после урока без ветки предлагаем следующий шаг дороги', () => {
  expect(offered('0.02')).toBe('0.02')
  expect(nextStop(before('0.02'))).toMatchObject({ kind: 'step', district: { id: 'tea' } })
})

test('после урока с веткой идут её остановки по порядку, потом дорога', () => {
  expect(offered('0.03')).toEqual({ problems: '0.02' })
  expect(offered('0.03', ['drill-0.02'])).toEqual({ page: 'breath' })
  expect(offered('0.03', ['drill-0.02'], ['manual/breath'])).toBe('0.03')
})

test('пройденную раньше остановку пропускаем, а не ждём', () => {
  expect(offered('0.03', [], ['manual/breath'])).toEqual({ problems: '0.02' })
  expect(offered('mika', ['drill-0.09', 'drill-0.10'])).toEqual({ problems: '0.11' })
})

test('партия после урока ветку не отменяет, следующий урок отменяет', () => {
  expect(offered('0.12', ['drill-0.09'])).toEqual({ problems: '0.10' })
  expect(offered('0.13')).toBe('0.13')
})

test('начатую партию продолжаем, назад за веткой не зовём', () => {
  const state = { ...before('mika'), beat: { mika: { w: 0, l: 1 } } }
  expect(nextStop(state)).toMatchObject({ kind: 'step', step: { id: 'mika' } })
})

test('пропущенную ветку больше не предлагаем', () => {
  expect(offered('0.03', [skipMark('0.02')])).toBe('0.03')
})

test('закрытое не предлагаем никогда', () => {
  for (const { id } of route) {
    const next = nextStop(before(id))!
    if (next.kind === 'branch') expect(next.onward?.id, next.branch.at).toBe(id)
    else expect(next.step.id).toBe(id)
  }
})

test('в новом районе не зовём назад, в конце дороги звать некуда', () => {
  expect(offered('st-market')).toBe('st-market')
  expect(nextStop(before(null))).toEqual(expect.not.objectContaining({ onward: expect.anything() }))
  expect(offered(null, [], ['manual/ahead', 'manual/r-shape'])).toBeNull()
})
