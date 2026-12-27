// Чтение и запись tropa.v1. Если формат поменяется, рядом появится v2.ts, а экраны не изменятся.
import { readJson, writeJson } from '../../platform/index.ts'
import type { Saved } from './types.ts'

const KEY = 'tropa.v1'

export const blank = (): Saved => ({
  hero: { name: 'Вы', face: 'hero-a' },
  done: {},
  beat: {},
  notes: [],
  read: {},
  fix: [],
  games: [],
  skill: {},
  open: {},
  set: {
    theme: 'auto',
    scene: 'auto',
    board: 'kaya',
    stones: 'shell',
    coords: false,
    sound: true,
    light: true,
    tone: 'auto',
    land: true,
  },
})

/** Образец для показа и проверки: середина первого района. Включают его из панели разработчика. */
export const sample = (): Saved => ({
  ...blank(),
  done: { 'st-arrive': 1, '0.01': 1, '0.02': 1, '0.03': 1, 'mika-first': 1, '0.04': 1 },
  beat: { 'mika-first': { w: 1, l: 1 } },
  notes: ['Чёрные и белые камни', 'Кто начинает'],
  fix: [{ lesson: '0.02', i: 1 }],
  games: [
    { id: newId(), kind: 'bot', foe: 'mika', won: true, sum: 'Первый камень снят, и он ваш', n: 9 },
    { id: newId(), kind: 'bot', foe: 'mika', won: false, sum: 'Мика снимает камень первой', n: 9 },
  ],
})

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
export const newId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (byte) => LETTERS[byte % LETTERS.length]).join('')

/** Дополняет запись полями, которых в ней ещё не было. */
export function complete(state: Partial<Saved>): Saved {
  const empty = blank()
  return {
    ...empty,
    ...state,
    set: { ...empty.set, ...state.set },
    games: (state.games ?? []).map((game) => {
      // Записи, сделанные до истории с адресами.
      const live = game['live'] as string | undefined
      return {
        ...game,
        id: game.id || newId(),
        kind: game.kind || (live ? 'ogs' : 'bot'),
        ...(live && { who: game.who || live }),
      }
    }),
  }
}

export function readSaved(): Saved {
  const stored = readJson<Partial<Saved>>(KEY)
  const state = stored ? complete(stored) : blank()
  // С какого дня человек здесь: по первой партии, если раньше это не записали.
  const first = Math.min(Date.now(), ...state.games.map((game) => game.at || Infinity))
  return { ...state, since: state.since || first }
}
export const writeSaved = (state: Saved): void => writeJson(KEY, state)
