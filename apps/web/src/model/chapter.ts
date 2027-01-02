// Сводка главы: что в районе пройдено, что осталось и куда идти за первым несделанным.
import {
  type Branch,
  type BranchStop,
  type District,
  findLesson,
  manualIndex,
  newArticleOf,
  people,
  positions,
  type TrailStep,
} from '@tropa/content'
import { examOf, isExamPassed } from './exam.ts'
import type { Saved } from './saved/types.ts'
import { branchStatus, findStep, isDone, notesAt, stepStatus, stepTitle } from './trail.ts'

/** Куда вести: шаг дороги, остановка на ветке или страница справочника. */
export type ChapterGoal = { title: string } & (
  { step: string } | { stop: BranchStop } | { page: string } | { mistakes: true }
)
export interface ChapterRow {
  kind: 'road' | 'tasks' | 'exam' | 'games' | 'notes' | 'pages' | 'fix'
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

const stopTitle = (stop: BranchStop, branch: Branch): string => {
  if ('problems' in stop) return findLesson(stop.problems)!.title
  if ('lesson' in stop) return findLesson(stop.lesson)!.title
  if ('position' in stop) return positions[stop.position]!.title
  return branch.title
}
const pageGoal = (page: string): ChapterGoal => ({ title: manualIndex[page]?.title ?? page, page })

/** Строки без ошибок: по ним считается, сколько главы пройдено. */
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
    const goal = 'page' in stop ? pageGoal(stop.page) : { title: stopTitle(stop, branch), stop }
    return { done: status === 'done', isOpen: status === 'open', goal }
  }
  const lessons = steps.filter(({ kind }) => kind === 'lesson')
  const duels = steps.filter((step) => step.kind === 'duel')
  const articles = lessons.flatMap(({ id }): Item[] => {
    const page = newArticleOf(id)
    return page
      ? [{ done: !!state.read[`manual/${page}`], isOpen: isDone(state, id), goal: pageGoal(page) }]
      : []
  })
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
    rowOf('pages', [...articles, ...stops.filter(({ stop }) => 'page' in stop).map(stopItem)]),
  ]
  return rows.filter(({ all }) => all > 0)
}

/** Ошибки из уроков этой главы, которые ждут повторения. Нет их: нет и строки. */
export function chapterFix(state: Saved, district: District): ChapterRow | null {
  const waiting = state.fix.filter(({ lesson }) => lesson && findStep(lesson)?.district === district)
  if (!waiting.length) return null
  const next: ChapterGoal = { title: findLesson(waiting[0]!.lesson!)!.title, mistakes: true }
  return { kind: 'fix', done: 0, all: waiting.length, next }
}

/** Сколько главы пройдено, в процентах. 100 только когда сделано всё. */
export function chapterPercent(rows: ChapterRow[]): number {
  const sum = (key: 'done' | 'all') => rows.reduce((total, row) => total + row[key], 0)
  return Math.floor((sum('done') / sum('all')) * 100)
}
