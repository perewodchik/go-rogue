import type { Report } from './verify.ts'
import type { MoveText, PlayPosition, Problem } from '../src/types.ts'
import { inOrder, type Numbers } from './numbers.ts'
import { readOwn, readSenseis } from './sources.ts'

interface SenseisProblem {
  id: string
  topic: string
  source: string
  size: number
  black: string
  white: string
}
interface PickedProblem {
  id: string
  task: string
  line: MoveText[]
  alternatives?: MoveText[][]
  /** Как задачу проверил человек. */
  checked: string
}

const points = (text: string) => (text ? text.split(' ') : [])

/** Задачи к урокам: позиция из Sensei's Library, условие и решение проверены руками. */
export function buildProblems(numbers: Numbers, report: Report): Record<string, Problem[]> {
  const all = new Map(readSenseis<SenseisProblem[]>('problems').map((problem) => [problem.id, problem]))
  const toProblem = ({ id, task, line, alternatives = [] }: PickedProblem): Problem => {
    const { size, black, white, source } = all.get(id)!
    return { id, size, black: points(black), white: points(white), line, alternatives, task, source }
  }
  const picked = Object.entries(readOwn<Record<string, PickedProblem[]>>('problems'))
  return Object.fromEntries(
    picked.map(([lesson, list]) => {
      const known = (numbers.problems[lesson] ??= [])
      return [lesson, inOrder(list, known, ({ id }) => id, `урок ${lesson}`, report).map(toProblem)]
    }),
  )
}

/** Сколько всего задач собрано по темам. */
export function countTopics(): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { topic } of readSenseis<SenseisProblem[]>('problems')) counts[topic] = (counts[topic] ?? 0) + 1
  return counts
}

export const buildPositions = ({ positions }: Numbers, report: Report): PlayPosition[] =>
  inOrder(readSenseis<PlayPosition[]>('drills'), positions, ({ title }) => title, 'позиции', report)
