import { expect, test } from 'vitest'
import { beyond } from './beyond.ts'

/** Правый верхний угол 11×11. */
const VIEW = { size: 19, x0: 8, y0: 0, x1: 18, y1: 10 }

test('за краем отмечены камни, к которым ведут линии картинки', () => {
  // D4 стоит наискосок, Q16 виден, Q4 ниже, D16 левее.
  expect(beyond(VIEW, ['dp', 'dd'], ['pd', 'pp'])).toEqual([
    { point: 'dd', stone: 'B' },
    { point: 'pp', stone: 'W' },
  ])
})
test('на одной линии остаётся ближний камень', () => {
  expect(beyond(VIEW, ['pq'], ['pn'])).toEqual([{ point: 'pn', stone: 'W' }])
})
