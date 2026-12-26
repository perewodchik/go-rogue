import { beforeEach, expect, test, vi } from 'vitest'

const KEY = 'tropa.v1'
const stored = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value),
  removeItem: (key: string) => stored.delete(key),
})
const written = () => JSON.parse(stored.get(KEY)!) as Record<string, unknown>

/** Приложение, открытое заново. */
async function open(saved?: object) {
  vi.resetModules()
  stored.clear()
  if (saved) stored.set(KEY, JSON.stringify(saved))
  return import('./index.ts')
}
beforeEach(() => stored.clear())

test('первый запуск начинается с первой сцены и ничего не записывает, пока человек ничего не сделал', async () => {
  const { getSaved, finishStep, currentStep } = await open()
  expect(getSaved()).toMatchObject({ done: {}, hero: { name: 'Вы' }, fix: [] })
  expect(currentStep(getSaved())?.id).toBe('st-arrive')
  expect(stored.size).toBe(0)
  finishStep('st-arrive')
  expect(written()).toMatchObject({ done: { 'st-arrive': 1 } })
})

test('старая запись открывается, незнакомые поля остаются', async () => {
  const games = [
    { foe: 'mika', won: true, sum: 'x', n: 9, at: 5 },
    { live: 'Гость', won: null, sum: '', n: 19 },
  ]
  const { getSaved, setSetting } = await open({
    done: { '0.01': 1 },
    games,
    set: { board: 'slate' },
    later: 7,
  })
  const state = getSaved()
  expect(state.set).toMatchObject({ board: 'slate', stones: 'shell', sound: true })
  expect(state.games.map(({ kind, who }) => [kind, who])).toEqual([
    ['bot', undefined],
    ['ogs', 'Гость'],
  ])
  expect(state.games[0]!.id).toMatch(/^[a-z2-9]{10}$/)
  expect(state).toMatchObject({ since: 5, later: 7 })
  setSetting('coords', true)
  expect(written()).toMatchObject({ later: 7, set: { board: 'slate', coords: true } })
})

test('помнит сорок незаконченных партий, пустую не хранит', async () => {
  const { getSaved, saveOpenGame, openGames, openGame } = await open({})
  const game = (id: string) => ({ D: { id, foe: 'mika' }, ho: 0, log: [{ c: 'B' as const, p: 'cc' }] })
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'a', 'g']) saveOpenGame(id, game(id))
  expect(Object.keys(getSaved().open)).toEqual(['b', 'c', 'd', 'e', 'f', 'a', 'g'])
  saveOpenGame('c', { ...game('c'), log: [] })
  saveOpenGame('d', null)
  expect(openGames(getSaved())).toHaveLength(5)
  expect(openGame(getSaved(), 'c')).toBeNull()
  for (let i = 0; i < 50; i++) saveOpenGame(`free-${i}`, game(`free-${i}`))
  expect(openGames(getSaved())).toHaveLength(40)
})

test('ошибка записывается один раз, архив обновляет партию с тем же номером', async () => {
  const { getSaved, addMistake, dropMistake, addGame, findGame } = await open({})
  addMistake({ lesson: '0.09', i: 1 })
  addMistake({ lesson: '0.09', i: 1 })
  addMistake({ lesson: '0.09', step: 1 })
  dropMistake({ lesson: '0.09', i: 1 })
  expect(getSaved().fix).toEqual([{ lesson: '0.09', step: 1 }])
  const { id } = addGame({ kind: 'bot', foe: 'mika', won: true, sum: 'x', n: 9 })
  addGame({ kind: 'bot', foe: 'toma', won: false, sum: 'y', n: 9 })
  addGame({ id, kind: 'bot', foe: 'mika', won: true, sum: 'z', n: 9 })
  expect(getSaved().games.map(({ sum }) => sum)).toEqual(['y', 'z'])
  expect(findGame(getSaved(), id)?.foe).toBe('mika')
})

test('начать с уровня и начать с нуля', async () => {
  const { getSaved, skipTo, startOver, currentStep, setSetting, nextAdvice } = await open({})
  skipTo('tea')
  expect(currentStep(getSaved())?.id).toBe('goro')
  // Пропущенные уроки ничего не решили: совет начинает с их задач.
  expect(nextAdvice(getSaved()).why).toEqual({ t: 'Урок пройден, задач ещё не решали.' })
  setSetting('stones', 'glass')
  startOver('blank')
  expect(getSaved()).toMatchObject({ done: {}, set: { stones: 'glass' } })
  expect(getSaved().zero).toBeGreaterThan(0)
})
