import type { JourneyStep, StepData, Visit } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { overviewOf } from './overview.ts'
import { buildPath } from './path.ts'
import { groupPeople, visitWords } from './people.ts'

let at = 0
const step = (name: string, data: StepData = {}, page = 'trail', pause = 1000): JourneyStep => {
  at += pause
  return { at, name, page, data }
}
const lesson = () => [
  step('start', { path: '/' }),
  step('profile', { kyu: 30 }),
  step('page', { to: 'trail', from: 'trail', how: 'start' }),
  step('press', { label: 'Начать урок', area: 'страница' }),
  step('sit', { kind: 'step', id: '0.05', what: 'lesson', how: 'press', by: 'Начать урок' }),
  step('step', { at: 1, of: 4, title: 'Ко' }),
  step('hide', {}, 'trail', 1000),
  step('show', {}, 'trail', 60_000),
  step('answer', { id: '0.05/1', ok: false, first: true }),
  step('answer', { id: '0.05/1', ok: true, first: false }),
  step('step', { at: 4, of: 4 }),
  step('done', { id: '0.05', again: false }),
  step('rise', { seconds: 66 }),
  step('press', { label: 'Знания', area: 'меню' }),
  step('page', { to: 'book', from: 'trail', how: 'press', by: 'Знания' }),
]

test('события складываются в остановки', () => {
  const path = buildPath(lesson())
  expect(path.map(({ title, cause }) => [title, cause])).toEqual([
    ['Тропа', 'открыл сайт'],
    [expect.stringMatching(/^Урок «/), 'нажатие «Начать урок»'],
    ['Тропа', ''],
    ['Знания', 'нажатие «Знания»'],
  ])
  const [, study] = path
  expect(study!.facts).toEqual(['дошёл до шага 4 из 4', 'верно 1, ошибок 1', 'пройдено'])
  expect(study!.tone).toBe('ok')
  // Минуту вкладка была свёрнута: она не считается.
  expect(study!.ms).toBe(7000)
})

test('пути вместе: переходы, где закончили, где ошибаются', () => {
  const { moves, ends, hard } = overviewOf([
    { visit: 'a', steps: lesson() },
    { visit: 'b', steps: lesson() },
  ])
  expect(moves[0]!.count).toBe(2)
  expect(ends).toEqual([{ name: 'Знания', count: 2 }])
  expect(hard).toEqual([{ name: expect.stringMatching(/^Урок/), count: 2 }])
})

test('устройство и экран одной строкой', () => {
  const info = { device: 'phone', model: 'Pixel 9', system: 'Android 16', browser: 'Chrome/140' }
  const visit = { ip: '10.0.0.1', info: { ...info, screen: '412×915', ratio: 2.625, size: '412×780' } }
  expect(visitWords(visit as unknown as Visit)).toBe(
    '10.0.0.1 · телефон Pixel 9 · Chrome, Android 16 · экран 1082×2402 (412×915, плотность 2.625) · окно 412×780',
  )
})

test('гость, который вошёл, это тот же человек', () => {
  const visit = (id: string, device: string, login: string | null, seen: number): Visit => {
    return { id, device, login, seen, started: seen, who: null, ip: '', info: { name: '' }, steps: 2 }
  }
  const people = groupPeople([
    visit('d', 'two', 'sveta', 4),
    visit('c', 'one', 'sveta', 3),
    visit('b', 'three', null, 2),
    visit('a', 'one', null, 1),
  ])
  expect(people.map(({ name, visits, steps }) => [name, visits.length, steps])).toEqual([
    ['sveta', 3, 6],
    ['Гость three', 1, 2],
  ])
})
