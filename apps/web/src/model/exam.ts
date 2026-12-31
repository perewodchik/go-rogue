// Экзамен главы: что в него берут и когда он сдан. Дорогу он не держит и кю не меняет.
import {
  type CountedDiagram,
  type District,
  districts,
  examCounts,
  type ExamQuestion,
  examTheory,
  type ExerciseRef,
  refOf,
  type TasksStop,
} from '@tropa/content'
import type { Saved } from './saved/types.ts'

/** Сколько спрашивают и сколько нужно с первого раза. */
export const EXAM = { tasks: 10, older: 3, theory: 4, pass: { tasks: 8, theory: 3 } } as const

export interface Exam {
  tasks: ExerciseRef[]
  /** Партия, счёт которой надо назвать. С храма она занимает место одной задачи. */
  count?: CountedDiagram
  theory: ExamQuestion[]
}
export type Verdict = { tasks: number; theory: number; passed: boolean }

export const examOf = ({ steps }: District): TasksStop =>
  steps.find((step): step is TasksStop => step.kind === 'tasks' && !!step.exam)!

/**
 * Отметка о сдаче лежит среди пройденного отдельно от самого шага:
 * раньше на его месте стояла обычная подборка, и решившие её экзамен ещё не сдавали.
 */
export const examMark = ({ id }: District): string => `exam-${id}`
export const isExamPassed = (state: Saved, district: District): boolean => !!state.done[examMark(district)]

/** Что спрашивали в прошлый раз, пока открыта вкладка: на пересдаче это берут последним. */
const asked = new Map<string, Set<string>>()

export function takeQuestions(district: District, random: () => number = Math.random): Exam {
  const before = asked.get(district.id) ?? new Set<string>()
  const pick = <T>(pool: readonly T[], n: number, keyOf: (one: T) => string, lessonOf: (one: T) => string) =>
    choose(shuffle(pool, random), n, (one) => before.has(keyOf(one)), lessonOf)
  const lessonOf = (name: string) => refOf(name).lesson
  const own = examOf(district).tasks
  const older = districts.slice(0, districts.indexOf(district)).flatMap((past) => examOf(past).tasks)
  const old = pick(older, EXAM.older, String, lessonOf)
  // Партии на доске разные, а слов у них нет: отличаем их по камням.
  const [count] = pick(examCounts[district.id] ?? [], 1, stonesOf, stonesOf)
  const left = EXAM.tasks - old.length - (count ? 1 : 0)
  const names = shuffle([...pick(own, left, String, lessonOf), ...old], random)
  const theory = pick(
    examTheory[district.id]!,
    EXAM.theory,
    ({ question }) => question,
    ({ lesson }) => lesson,
  )
  asked.set(
    district.id,
    new Set([...names, ...theory.map(({ question }) => question), ...(count ? [stonesOf(count)] : [])]),
  )
  return { tasks: names.map(refOf), theory, ...(count && { count }) }
}
const stonesOf = ({ black }: CountedDiagram): string => black.join()

/** Сначала новое и из разных уроков, потом новое, потом то, что уже спрашивали. */
function choose<T>(pool: T[], n: number, isOld: (one: T) => boolean, lessonOf: (one: T) => string): T[] {
  const lessons = new Set<string>()
  const rank = new Map(
    pool.map((one): [T, number] => {
      if (isOld(one)) return [one, 2]
      const isRepeat = lessons.has(lessonOf(one))
      lessons.add(lessonOf(one))
      return [one, isRepeat ? 1 : 0]
    }),
  )
  return [...pool].sort((a, b) => rank.get(a)! - rank.get(b)!).slice(0, n)
}

export function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const mixed = [...list]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!]
  }
  return mixed
}

/** Ответы по порядку: сначала задачи и счёт, потом теория. true: верно с первого раза. */
export function judge(answers: readonly boolean[]): Verdict {
  const count = (list: readonly boolean[]) => list.filter(Boolean).length
  const tasks = count(answers.slice(0, EXAM.tasks))
  const theory = count(answers.slice(EXAM.tasks))
  return { tasks, theory, passed: tasks >= EXAM.pass.tasks && theory >= EXAM.pass.theory }
}
