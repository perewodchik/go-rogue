// Сводка главы: что в районе пройдено, что осталось и куда идти за первым несделанным.
import {
  type Branch,
  type BranchStop,
  type District,
  findLesson,
  people,
  positions,
  type SetStop,
  type TrailStep,
} from '@tropa/content'
import { examOf, isExamPassed } from './exam.ts'
import type { Saved } from './saved/types.ts'
import { branchStatus, isDone, notesAt, stepStatus, stepTitle } from './trail.ts'

/** Куда вести: шаг дороги или остановка на ветке. */
export type ChapterGoal = { title: string } & ({ step: string } | { stop: BranchStop })
export interface ChapterRow {
  kind: 'road' | 'tasks' | 'exam' | 'games' | 'notes'
  done: number
  all: number
  /** Первое несделанное, до которого уже дошли. Нет: всё сделано или остальное впереди. */
  next?: ChapterGoal
}
interface Item {
  done: boolean
  isOpen: boolean
  goal: ChapterGoal
}
const rowOf = (kind: ChapterRow['kind'], items: Item[]): ChapterRow => {
  const next = items.find((item) => !item.done && item.isOpen)?.goal
  return { kind, done: items.filter(({ done }) => done).length, all: items.length, ...(next && { next }) }
}

/** Как называется подборка: как её урок или как вся ветка. */
export const setTitle = ({ about }: SetStop, { title }: Branch): string =>
  about ? findLesson(about)!.title : title
const stopTitle = (stop: BranchStop, branch: Branch): string => {
  if ('problems' in stop) return findLesson(stop.problems)!.title
  if ('lesson' in stop) return findLesson(stop.lesson)!.title
  if ('position' in stop) return positions[stop.position]!.title
  return 'set' in stop ? setTitle(stop, branch) : branch.title
}

/** По этим строкам считается, сколько главы пройдено. Страниц справочника тут нет: их читают по желанию. */
export function chapterRows(state: Saved, district: District): ChapterRow[] {
  const { steps, branches } = district
  const stepItem = (step: TrailStep): Item => ({
    done: isDone(state, step.id),
    isOpen: stepStatus(state, step.id) !== 'lock',
    goal: { title: stepTitle(step), step: step.id },
  })
  const stops = branches.flatMap((branch) => branch.stops.map((stop) => ({ branch, stop })))
  const stopItem = ({ branch, stop }: (typeof stops)[number]): Item => {
    const status = branchStatus(state, stop, branch.at)
    return {
      done: status === 'done',
      isOpen: status === 'open',
      goal: { title: stopTitle(stop, branch), stop },
    }
  }
  const lessons = steps.filter(({ kind }) => kind === 'lesson')
  const duels = steps.filter((step) => step.kind === 'duel')
  const rows = [
    rowOf('road', lessons.map(stepItem)),
    rowOf('tasks', [
      ...steps.filter((step) => step.kind === 'tasks' && !step.exam).map(stepItem),
      ...stops.filter(({ stop }) => !('page' in stop)).map(stopItem),
    ]),
    rowOf(
      'exam',
      [examOf(district)].map((step) => ({ ...stepItem(step), done: isExamPassed(state, district) })),
    ),
    rowOf('games', duels.map(stepItem)),
    rowOf(
      'notes',
      duels.flatMap(({ id, rival }) =>
        notesAt(state, id).all.map((note) => ({
          done: state.notes.includes(note.id),
          isOpen: stepStatus(state, id) !== 'lock',
          goal: { title: people[rival].name, step: id },
        })),
      ),
    ),
  ]
  return rows.filter(({ all }) => all > 0)
}

/** Сколько главы пройдено, в процентах. 100 только когда сделано всё. */
export function chapterPercent(rows: ChapterRow[]): number {
  const sum = (key: 'done' | 'all') => rows.reduce((total, row) => total + row[key], 0)
  return Math.floor((sum('done') / sum('all')) * 100)
}
