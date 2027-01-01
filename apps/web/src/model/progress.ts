// Что человек прошёл, с кем играл, что прочитал и где ошибся.
import { type ExerciseRef, type Note, notes, route, type SkipLevel } from '@tropa/content'
import { note as tell } from '../platform/index.ts'
import { changeSaved, getSaved, replaceSaved } from './saved/store.ts'
import type { Bookmark, DuelRecord, OpenGame, Saved } from './saved/types.ts'
import { blank, sample } from './saved/v1.ts'
import { SKIP_TO } from './skills/evidence.ts'
import { keyOf, sameRef } from './skills/exercises.ts'
import { skipMark } from './trail.ts'

const mark = (record: Record<string, 1>, ids: string[]): Record<string, 1> => ({
  ...record,
  ...Object.fromEntries(ids.map((id): [string, 1] => [id, 1])),
})

/** Шаг тропы, задачи урока (drill-0.09) или позиция (pos-3). */
export function finishStep(...ids: string[]): void {
  tell('done', { id: ids.join(' '), again: ids.every((id) => getSaved().done[id]) })
  changeSaved(({ done }) => ({ done: mark(done, ids) }))
}

/** Дальше по дороге: этот шаг или ветку у него больше не предлагаем, но пройти их можно. */
export const skipPast = (id: string): void => finishStep(skipMark(id))

/** Ошибка в задачах шага тропы или ветки. */
export const addMiss = (stop: string): void =>
  changeSaved(({ miss }) => ({ miss: { ...miss, [stop]: (miss?.[stop] ?? 0) + 1 } }))

/** Кто уже играет, начинает не с первого шага: открываем тропу до его уровня. */
export function skipTo(level: SkipLevel): void {
  const end = route.findIndex((step) => step.id === SKIP_TO[level])
  // Задач он не решал: они ждут позади открытыми.
  const ids = route.slice(0, end).map(({ kind, id }) => (kind === 'tasks' ? skipMark(id) : id))
  tell('skip', { level, steps: ids.length })
  changeSaved(({ done }) => ({ done: mark(done, ids), skip: level }))
}

/** Ошибка вернётся на повторение, пока её не решат с первого раза. */
export const addMistake = (ref: ExerciseRef): void =>
  changeSaved(({ fix }) => (fix.some((known) => sameRef(known, ref)) ? {} : { fix: [...fix, ref] }))
export function dropMistake(ref: ExerciseRef): void {
  if (getSaved().fix.some((known) => sameRef(known, ref))) tell('fixed', { id: keyOf(ref) })
  changeSaved(({ fix }) => ({ fix: fix.filter((known) => !sameRef(known, ref)) }))
}

export function giveNote(note: Note): void {
  tell('gift', { id: String(note.id) })
  changeSaved((state) => ({ notes: [...state.notes, note.id] }))
}
export const giveAllNotes = (): void =>
  changeSaved(() => ({ notes: notes.filter((note) => note.parts).map((note) => note.id) }))

export function markRead(page: string): void {
  if (!getSaved().read[page]) tell('read', { id: page })
  changeSaved(({ read }) => (read[page] ? {} : { read: mark(read, [page]) }))
}
export const setBookmark = (place: Bookmark): void =>
  changeSaved(({ book }) => {
    const isSame = Object.entries(place).every(([key, value]) => book?.[key as keyof Bookmark] === value)
    return isSame ? {} : { book: { last: '', note: '', page: '', num: true, ...book, ...place } }
  })

export const duelRecord = (state: Saved, id: string): DuelRecord => state.beat[id] ?? { w: 0, l: 0 }
/** Записывает счёт. Запись появляется уже в начале партии: по ней видно, с кем человек знаком. */
export const setDuelRecord = (id: string, record: DuelRecord): void =>
  changeSaved(({ beat }) => ({ beat: { ...beat, [id]: record } }))

/** Столько не наберётся случайно, а лишнюю партию убирают сами на вкладке «Партия». */
const MOST_OPEN = 40
/** Партия, которую можно продолжить. Без ходов продолжать нечего. */
export function openGame(state: Saved, id: string): OpenGame | null {
  const game = state.open[id]
  return game?.log?.length ? game : null
}
export const openGames = (state: Saved): OpenGame[] =>
  Object.values(state.open).filter((game) => game.log?.length)

/** null: партия закончена. Самые старые незаконченные забываем. */
export function saveOpenGame(id: string, game: OpenGame | null): void {
  changeSaved(({ open }) => {
    const { [id]: _, ...others } = open
    if (!game?.log.length) return { open: others }
    const recent = Object.entries(others).slice(-(MOST_OPEN - 1))
    return { open: { ...Object.fromEntries(recent), [id]: game } }
  })
}

/** Начать с нуля или с образца. Другие устройства узнают об этом по zero и не вернут старое. */
export function startOver(mode: 'blank' | 'sample', { keepHero = false } = {}): void {
  tell('reset', { mode })
  const { set, hero } = getSaved()
  const fresh = mode === 'sample' ? sample() : blank()
  replaceSaved({ ...fresh, set, zero: Date.now(), ...(keepHero && { hero }) })
}
