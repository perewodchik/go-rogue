// Вычисления по пути: чистые функции от прогресса.
import {
  type BranchStop,
  type District,
  lessons,
  findLesson,
  type Note,
  notes,
  type PersonId,
  positions,
  route,
  sideLessons,
  talkBefore,
  type TrailStep,
} from '@tropa/content'
import type { Saved } from './saved/types.ts'

/** skip: мимо прошли, но вернуться можно. */
export type StepStatus = 'done' | 'now' | 'skip' | 'lock'
export type RouteStep = (typeof route)[number]

export const isDone = (state: Saved, id: string): boolean => !!state.done[id]
/** Шаг дороги или урок на ветке. */
export const findStep = (id: string): RouteStep | undefined =>
  route.find((step) => step.id === id) ?? sideLessons.find((step) => step.id === id)

/** Отметка «пропустили» лежит среди пройденного: формат прежний, другие устройства её увидят. */
export const skipMark = (id: string): string => `skip-${id}`
/** Дорога дальше этого шага открыта: он пройден или его пропустили. У урока такая отметка значит ветку. */
export const isPassed = (state: Saved, { id, kind }: TrailStep): boolean =>
  isDone(state, id) || (kind !== 'lesson' && isDone(state, skipMark(id)))

/** Камни с задачами, часть встреч и уроков появились на дороге позже соседей. */
const isLate = (step: TrailStep): boolean => step.kind === 'tasks' || ('late' in step && !!step.late)
const isBoss = (step: TrailStep): boolean => step.kind === 'duel' && !!step.boss
type DuelStop = Extract<TrailStep, { kind: 'duel' }>
/** Хозяин района: он ставит подпись. */
export const bossOf = ({ steps }: District): PersonId => (steps.find(isBoss) as DuelStop).rival
/**
 * Мимо шага прошли ещё до того, как он встал на это место. Подпись района уже есть: назад не зовём.
 * Внутри района поздний шаг пройден мимо, когда следующий за ним обычный уже пройден.
 */
function isOvertaken(state: Saved, at: number): boolean {
  const step = route[at]!
  const boss = step.district.steps.find(isBoss)
  if (boss && boss.id !== step.id && isPassed(state, boss)) return true
  if (!isLate(step)) return false
  const after = route.slice(at + 1).find((step) => !isLate(step))
  return !!after && isPassed(state, after)
}
/** Первый непройденный шаг. Нет: тропа пройдена. Поздние шаги назад не зовут. */
export const currentStep = (state: Saved): RouteStep | undefined =>
  route.find((step, i) => !isPassed(state, step) && !isOvertaken(state, i))
/** Дошли ли до шага или прошли мимо него. */
const isBehind = (state: Saved, id: string): boolean => {
  const step = findStep(id)
  const now = currentStep(state)
  return !!step && (!now || route.indexOf(step) < route.indexOf(now))
}
export function stepStatus(state: Saved, id: string): StepStatus {
  if (isDone(state, id)) return 'done'
  if (currentStep(state)?.id === id) return 'now'
  return isBehind(state, id) ? 'skip' : 'lock'
}
/** Отметка «разговор перед партией уже был» лежит среди пройденного, как и пропуск. */
export const talkMark = (duel: string): string => `talk-${duel}`
/** Перед первой партией соперник говорит с игроком. За доской уже сидели: второй раз не говорим. */
export const hasTalkAhead = (state: Saved, { id, kind }: TrailStep): boolean =>
  kind === 'duel' &&
  !!talkBefore(id) &&
  !isDone(state, talkMark(id)) &&
  !isDone(state, id) &&
  !state.beat[id] &&
  !state.open[id]

/** Сколько раз не получилось, прежде чем предложим пропустить. */
const ENOUGH_TRIES = 3
const isHard = (state: Saved, id: string): boolean => (state.miss?.[id] ?? 0) >= ENOUGH_TRIES
/**
 * Можно ли идти дальше, не пройдя шаг: мимо задач после трёх ошибок, мимо босса после трёх поражений,
 * мимо практики никогда. Экзамен дорогу не держит: она открыта и после неудачи.
 */
export function canSkip(state: Saved, step: RouteStep): boolean {
  if (stepStatus(state, step.id) !== 'now') return false
  if (step.kind === 'tasks') return !step.practice && isHard(state, step.id)
  return step.kind === 'duel' && !!step.boss && (state.beat[step.id]?.l ?? 0) >= ENOUGH_TRIES
}
/** Русское название: переводит экран. */
export const stepTitle = (step: TrailStep): string =>
  step.kind === 'lesson' ? findLesson(step.id)!.title : step.title

/** Какой это урок в своём районе, считая с единицы. */
export const lessonNumber = ({ id, district }: RouteStep): number =>
  district.steps.filter((step) => step.kind === 'lesson').findIndex((step) => step.id === id) + 1

/** Район, где человек сейчас. */
export const currentDistrict = (state: Saved): District => (currentStep(state) ?? route.at(-1)!).district

export interface Count {
  done: number
  all: number
}
/** Сколько уроков района пройдено. */
export function districtCount(state: Saved, district: District): Count {
  const own = district.steps.filter((step) => step.kind === 'lesson')
  return { done: own.filter((step) => isDone(state, step.id)).length, all: own.length }
}

type Duel = Extract<RouteStep, { kind: 'duel' }>
const duelOf = new Map(
  route.flatMap((step): [string, Duel][] => (step.kind === 'duel' ? [[step.id, step as Duel]] : [])),
)
const boardOf = (duel: Duel): number => duel.size ?? 9
const hasReached = (state: Saved, { id }: Duel): boolean =>
  stepStatus(state, id) !== 'lock' || !!state.beat[id]

/** Встретился ли соперник на тропе или за доской. */
export const hasMet = (state: Saved, who: PersonId): boolean =>
  [...duelOf.values()].some((duel) => duel.rival === who && hasReached(state, duel))

export interface NotesHere {
  all: Note[]
  have: Note[]
}
const counted = (state: Saved, all: Note[]): NotesHere => ({
  all,
  have: all.filter((note) => state.notes.includes(note.id)),
})
/** Записки одной встречи. */
export const notesAt = (state: Saved, duel: string): NotesHere =>
  counted(
    state,
    notes.filter((note) => note.parts && note.step === duel),
  )
/** Записки, которые соперник отдаёт на такой доске: со всех встреч, до которых дошли. */
export function notesOn(state: Saved, who: PersonId, size: number): NotesHere {
  const isOpen = (duel: Duel | undefined) =>
    duel?.rival === who && boardOf(duel) === size && hasReached(state, duel)
  return counted(
    state,
    notes.filter((note) => note.parts && isOpen(duelOf.get(note.step))),
  )
}
/** Что подарят за победу: сначала записки этой встречи, потом остальные с такой же доски. */
export function nextNote(state: Saved, who: PersonId, size: number, duel?: string): Note | undefined {
  const isNew = (note: Note) => !state.notes.includes(note.id)
  const own = duel ? notesAt(state, duel).all.find(isNew) : undefined
  return own ?? notesOn(state, who, size).all.find(isNew)
}

/** Урок, после которого позицию можно доиграть. */
export const lessonOfPosition = (index: number): string | undefined =>
  lessons.find((lesson) => lesson.title === positions[index]?.lesson)?.id

export type StopStatus = 'done' | 'open' | 'lock'
const isStopDone = (state: Saved, stop: BranchStop): boolean => {
  if ('problems' in stop) return isDone(state, `drill-${stop.problems}`)
  if ('set' in stop) return isDone(state, stop.set)
  if ('page' in stop) return !!state.read[`manual/${stop.page}`]
  if ('lesson' in stop) return isDone(state, stop.lesson)
  return isDone(state, `pos-${stop.position}`)
}
/** Состояние остановки на ветке, которая растёт из шага at. Вся ветка закрыта, пока он не пройден. */
export function branchStatus(state: Saved, stop: BranchStop, at: string): StopStatus {
  if (isStopDone(state, stop)) return 'done'
  return isDone(state, at) ? 'open' : 'lock'
}
