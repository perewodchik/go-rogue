import type { Report } from './verify.ts'
import type { MoveText, PlayPosition, Problem, WrongLine } from '../src/types.ts'
import { collected } from './collection.ts'
import { inOrder, type Numbers } from './numbers.ts'
import { readOwn, readSenseis } from './sources.ts'

interface PickedProblem {
  id: string
  task: string
  line: MoveText[]
  alternatives?: MoveText[][]
  /** Ошибки, которые стоит показать до конца. */
  wrong?: WrongLine[]
  /** Почему решение верно: видно после ответа. */
  explanation?: string
  /** Урок о приёме, которым она решается, если это не приём её урока. */
  about?: string
  /** Камни, если позицию из источника пришлось поправить: там задача труднее, чем нужно уроку. */
  stones?: Pick<Problem, 'black' | 'white'>
  /** Как задачу проверил человек. */
  checked: string
}

/** Задачи к урокам: позиция из Sensei's Library, условие и решение проверены руками. */
export function buildProblems(numbers: Numbers, report: Report): Record<string, Problem[]> {
  const toProblem = ({
    id,
    task,
    line,
    alternatives = [],
    stones,
    wrong,
    explanation,
    about,
  }: PickedProblem): Problem => {
    const { size, black, white, source } = collected(id)
    return {
      id,
      size,
      black,
      white,
      ...stones,
      line,
      alternatives,
      ...(wrong && { wrong }),
      task,
      ...(explanation && { explanation }),
      ...(about && { about }),
      source,
    }
  }
  const picked = Object.entries(readOwn<Record<string, PickedProblem[]>>('problems'))
  return Object.fromEntries(
    picked.map(([lesson, list]) => {
      const known = (numbers.problems[lesson] ??= [])
      return [lesson, inOrder(list, known, ({ id }) => id, `урок ${lesson}`, report).map(toProblem)]
    }),
  )
}

export const buildPositions = ({ positions }: Numbers, report: Report): PlayPosition[] =>
  inOrder(readSenseis<PlayPosition[]>('drills'), positions, ({ title }) => title, 'позиции', report)
