// Из чего состоит урок: диаграммы, частая ошибка, проверка себя, шаги для приложения.
import { type Color, coordsOf, otherColor, type Point, pointAt } from '@tropa/go'
import { problems } from './lessons.ts'
import type { Check, Diagram, Extra, Lesson, MoveText, Problem } from './types.ts'

/** Где искать решённое неверно: задача урока или его шаг. В таком виде ошибка лежит в прогрессе. */
export type ExerciseRef = { lesson: string; i: number } | { lesson: string; step: number }

interface StepBase {
  position: Diagram
  /** Нет у шагов, где только показывают. */
  ref?: ExerciseRef
}
export interface SolveStep extends StepBase {
  kind: 'solve'
  /** Верный ход за ходом. Чужие ходы доска делает сама. */
  line: MoveText[]
  alternatives: MoveText[][]
  answers: Color
  /** Условие. У проверки себя вместо него goal: одна цель без слов о том, чей ход. */
  task?: string
  goal?: string
}
export type LessonStep =
  | (StepBase & { kind: 'show'; trap?: true })
  | SolveStep
  | (StepBase & Omit<Extract<Extra, { kind: 'choice' }>, 'position'>)
  | (StepBase & Omit<Extract<Extra, { kind: 'dead' }>, 'position'>)

export function lessonSteps(lesson: Lesson): LessonStep[] {
  const steps: LessonStep[] = lesson.diagrams.map((position) => ({ kind: 'show', position }))
  if (lesson.trap) steps.push({ kind: 'show', position: lesson.trap, trap: true })
  steps.push(...lesson.checks.map((check, i) => checkStep(lesson, check, i)))
  steps.push(...lesson.extras.map(extraStep))
  // В каждом уроке есть хотя бы один свой ход.
  const [problem] = problems[lesson.id] ?? []
  if (!lesson.checks.length && problem) steps.push(problemStep(problem, { lesson: lesson.id, i: 0 }))
  return steps.map((step, i) =>
    step.kind === 'show' || step.ref ? step : { ...step, ref: { lesson: lesson.id, step: i } },
  )
}

export const problemSteps = (lesson: string): SolveStep[] =>
  (problems[lesson] ?? []).map((problem, i) => problemStep(problem, { lesson, i }))

function problemStep({ size, black, white, line, alternatives, task }: Problem, ref: ExerciseRef): SolveStep {
  const position = { text: '', size, black, white, moves: [], labels: {}, marks: [] }
  return { kind: 'solve', position, line, alternatives, answers: starter(line), task, ref }
}

function extraStep(extra: Extra): LessonStep {
  if (extra.kind !== 'solve') return extra
  const line = extra.position.moves
  return {
    kind: 'solve',
    position: extra.position,
    line,
    alternatives: [],
    answers: extra.answers ?? starter(line),
    task: extra.task,
  }
}

/** Проверка себя: та же позиция, отражённая и с другими цветами. Запоминается приём, а не место. */
function checkStep(lesson: Lesson, check: Check, order: number): SolveStep {
  const source = check.diagram === 'trap' ? lesson.trap! : lesson.diagrams[check.diagram]!
  const seed = lesson.id.charCodeAt(3) * 3 + order * 5 + 1
  const line = source.moves.slice(0, check.moves)
  const turn = turner(source.size, seed)
  const [black, white] = [source.black.map(turn.point), source.white.map(turn.point)]
  const position: Diagram = {
    text: '',
    size: source.size,
    ...(source.fragment && { fragment: true }),
    black: turn.swaps ? white : black,
    white: turn.swaps ? black : white,
    moves: [],
    labels: {},
    marks: [],
  }
  const turned = line.map((move): MoveText => `${turn.color(move[0] as Color)}${turn.point(move.slice(1))}`)
  const answers = turn.color(check.answers ?? starter(line))
  return { kind: 'solve', position, line: turned, alternatives: [], answers, goal: check.goal }
}

const starter = (line: MoveText[]) => line[0]![0] as Color

function turner(size: number, seed: number) {
  const last = size - 1
  const turn = 1 + (seed % 7)
  const swaps = seed % 2 === 1
  return {
    swaps,
    color: (color: Color): Color => (swaps ? otherColor(color) : color),
    point: (point: Point): Point => {
      let [x, y] = coordsOf(point)
      if (turn & 1) x = last - x
      if (turn & 2) y = last - y
      return turn & 4 ? pointAt(y, x) : pointAt(x, y)
    },
  }
}
