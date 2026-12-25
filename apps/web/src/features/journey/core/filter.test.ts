import type { Visit } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { type Filter, filterPeople, isEmpty, NO_FILTER } from './filter.ts'
import { groupPeople } from './people.ts'

const NOW = 100 * 864e5
const visit = (id: string, more: Partial<Visit>): Visit => ({
  id,
  device: id,
  who: null,
  login: null,
  ip: '10.0.0.1',
  info: { device: 'computer' },
  started: NOW,
  seen: NOW,
  steps: 4,
  ...more,
})
const people = groupPeople([
  visit('aaaaa', {}),
  visit('bbbbb', { login: 'mika', steps: 300, info: { device: 'phone', country: 'JP' } }),
  visit('ccccc', { seen: NOW - 3 * 864e5, steps: 40 }),
  visit('ddddd', { seen: NOW - 30 * 864e5, info: { device: 'tablet' }, ip: '10.0.0.9' }),
])
const names = (filter: Partial<Filter>) =>
  filterPeople(people, { ...NO_FILTER, ...filter }, NOW).map(({ visits }) => visits[0]!.id[0])

test('людей отбирают по каждому признаку и по нескольким сразу', () => {
  expect(names({})).toEqual(['a', 'b', 'c', 'd'])
  expect(names({ who: 'accounts' })).toEqual(['b'])
  expect(names({ who: 'guests' })).toEqual(['a', 'c', 'd'])
  expect(names({ when: 'day' })).toEqual(['a', 'b'])
  expect(names({ when: 'week' })).toEqual(['a', 'b', 'c'])
  expect(names({ device: 'phone' })).toEqual(['b', 'd'])
  expect(names({ device: 'computer' })).toEqual(['a', 'c'])
  expect(names({ size: 'short' })).toEqual(['a', 'd'])
  expect(names({ size: 'long', who: 'guests' })).toEqual(['c'])
  expect(names({ text: ' MIKA ' })).toEqual(['b'])
  expect(names({ text: 'jp' })).toEqual(['b'])
  expect(names({ text: '0.0.9' })).toEqual(['d'])
})

test('пробелы в поиске это ещё не фильтр', () => {
  expect(isEmpty({ ...NO_FILTER, text: '  ' })).toBe(true)
  expect(isEmpty({ ...NO_FILTER, size: 'short' })).toBe(false)
})
