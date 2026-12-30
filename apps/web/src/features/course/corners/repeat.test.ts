import { expect, test } from 'vitest'
import { dateOf, dayOf, dueToday, duesOf, nextDue } from './repeat.ts'

const after = (...keys: string[]) => ({
  read: Object.fromEntries(keys.map((key) => [`recall/${key}`, 1 as const])),
})

test('без ошибок вариант возвращается через 1, 3 и 7 дней, а потом больше нет', () => {
  const steps = ['a/100/ok', 'a/101/ok', 'a/104/ok', 'a/111/ok']
  const dues = steps.map((_, i) => duesOf(after(...steps.slice(0, i + 1))).get('a'))
  expect(dues).toEqual([101, 104, 111, Infinity])
  expect(nextDue(after(...steps))).toBeNull()
})
test('ошибка возвращает на завтра и ступень не меняет', () => {
  expect(duesOf(after('a/100/ok', 'a/101/ok', 'a/104/miss')).get('a')).toBe(105)
  expect(duesOf(after('a/100/ok', 'a/101/ok', 'a/104/miss', 'a/105/ok')).get('a')).toBe(112)
})
test('в один день ошибка важнее, а повторение раньше срока ничего не двигает', () => {
  expect(duesOf(after('a/100/ok', 'a/101/ok', 'a/101/miss')).get('a')).toBe(102)
  expect(duesOf(after('a/100/ok', 'a/101/ok', 'a/102/ok')).get('a')).toBe(104)
})
test('сегодня спрашивают всё, чей срок пришёл', () => {
  const state = after('a/100/ok', 'b/90/ok', 'c/101/ok')
  expect(dueToday(state, 101)).toEqual(['b', 'a'])
  expect(nextDue(state)).toBe(91)
})
test('номер дня и дата сходятся', () => {
  const noon = new Date(2026, 11, 29, 23, 59)
  expect(dateOf(dayOf(noon)).getDate()).toBe(29)
})
