// Вычисления по пути: чистые функции от прогресса.
import {
  type BranchStop,
  type District,
  lessons,
  findLesson,
  type Note,
  notes,
  people,
  personByName,
  type PersonId,
  positions,
  program,
  route,
  type TrailStep,
} from '@tropa/content'
import type { Saved } from './saved/types.ts'

export type StepStatus = 'done' | 'now' | 'lock'
export type RouteStep = (typeof route)[number]

export const isDone = (state: Saved, id: string): boolean => !!state.done[id]
export const findStep = (id: string): RouteStep | undefined => route.find((step) => step.id === id)
/** Первый непройденный шаг. Нет: тропа пройдена. */
export const currentStep = (state: Saved): RouteStep | undefined =>
  route.find((step) => !isDone(state, step.id))
export function stepStatus(state: Saved, id: string): StepStatus {
  if (isDone(state, id)) return 'done'
  return currentStep(state)?.id === id ? 'now' : 'lock'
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
/** Сколько уроков района пройдено. Пока уроков нет, all это сколько их обещает программа. */
export function districtCount(state: Saved, district: District): Count {
  const own = district.steps.filter((step) => step.kind === 'lesson')
  const promised = () =>
    stagesOf(district)
      .flatMap((stage) => stage.sections)
      .reduce((sum, section) => sum + section.lessons.length, 0)
  return { done: own.filter((step) => isDone(state, step.id)).length, all: own.length || promised() }
}
/** Ступени программы, которым учит район. Последний район учит двум. */
export const stagesOf = (district: District) =>
  program.filter(({ number }) => number === district.stage || (district.id === 'salon' && number === 6))

/** Сила. Пока партий мало, это оценка по пройденной программе. */
export function kyuOf(state: Saved): number {
  const done = route.filter((step) => step.kind === 'lesson' && isDone(state, step.id)).length
  return Math.max(18, 30 - Math.round((done * 12) / 46))
}

/** Встретился ли соперник на тропе или за доской. */
export const hasMet = (state: Saved, who: PersonId): boolean =>
  route.some(
    (step) =>
      step.kind === 'duel' &&
      step.rival === who &&
      (stepStatus(state, step.id) !== 'lock' || !!state.beat[step.id]),
  )

/** Какую записку соперник отдаст следующей. */
export function nextNote(state: Saved, who: PersonId): Note | undefined {
  const chapters = route.filter((step) => isDone(state, step.id)).map((step) => step.district.chapter)
  const reached = Math.max(...chapters, 0)
  return notes.find(
    (note) =>
      personByName(note.giver) === who &&
      note.parts &&
      note.stage <= reached &&
      !state.notes.includes(note.title),
  )
}

/** Записки соперника, которые уже можно получить, и полученные. */
export function notesOf(state: Saved, who: PersonId): { all: Note[]; have: Note[] } {
  const met = people[who] && route.find((step) => step.kind === 'duel' && step.rival === who)
  const reached = Math.max(currentDistrict(state).chapter, met ? met.district.chapter : 0)
  const all = notes.filter((note) => note.parts && personByName(note.giver) === who && note.stage <= reached)
  return { all, have: all.filter((note) => state.notes.includes(note.title)) }
}

/** Урок, после которого позицию можно доиграть. */
export const lessonOfPosition = (index: number): string | undefined =>
  lessons.find((lesson) => lesson.title === positions[index]?.lesson)?.id

export type StopStatus = 'done' | 'open' | 'lock'
/** Состояние остановки на ветке, которая растёт из шага at. */
export function branchStatus(state: Saved, stop: BranchStop, at: string): StopStatus {
  const open = (unlocked: boolean): StopStatus => (unlocked ? 'open' : 'lock')
  if ('notes' in stop) {
    const { all, have } = notesOf(state, stop.notes)
    return have.length && have.length === all.length ? 'done' : open(!!have.length)
  }
  if ('problems' in stop)
    return isDone(state, `drill-${stop.problems}`) ? 'done' : open(isDone(state, stop.problems))
  if ('page' in stop) return open(isDone(state, at))
  const lesson = lessonOfPosition(stop.position)
  if (isDone(state, `pos-${stop.position}`)) return 'done'
  return open((!!lesson && isDone(state, lesson)) || isDone(state, at))
}
