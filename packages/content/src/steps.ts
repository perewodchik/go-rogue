// Из чего состоит урок: диаграммы, частая ошибка, проверка себя, шаги для приложения.
import { Board, type Color, coordsOf, otherColor, type Point, pointAt } from '@tropa/go'
import { problems } from './lessons.ts'
import type {
  Check,
  Diagram,
  ExerciseRef,
  Extra,
  Lesson,
  LessonStep,
  MoveText,
  Problem,
  SolveStep,
} from './types.ts'
import { onWholeBoard } from './whole-board.ts'
import type { TaskName } from './world-types.ts'

export type { ExerciseRef, LessonStep, SolveStep }

/** Шаги для урока: позиции стоят на целой доске. */
export const lessonSteps = (lesson: Lesson): LessonStep[] =>
  sourceSteps(lesson).map((step, i) => onWholeBoard(step, lesson.id, i))

/** 0.09/1 → вторая задача урока, 0.09:4 → пятый шаг урока. */
export function refOf(name: TaskName): ExerciseRef {
  const [lesson = '', at] = name.split(/[/:]/)
  return name.includes('/') ? { lesson, i: Number(at) } : { lesson, step: Number(at) }
}

/** Те же шаги на досках, как в материалах. */
export function sourceSteps(lesson: Lesson): LessonStep[] {
  const steps: LessonStep[] = lesson.diagrams.map((position) => ({ kind: 'show', position }))
  if (lesson.trap) steps.push({ kind: 'show', position: lesson.trap, trap: true })
  steps.push(...lesson.checks.map((check, i) => checkStep(lesson, check, i)))
  steps.push(...lesson.extras.map(extraStep))
  // В каждом уроке есть хотя бы один свой ход.
  const [problem] = problems[lesson.id] ?? []
  if (!lesson.checks.length && problem) {
    const last = problemStep(problem, { lesson: lesson.id, i: 0 })
    // Урок может поставить задачу раньше сам, чтобы потом её продолжить.
    const at = steps.findIndex((step) => isSame(step, last))
    if (at < 0) steps.push(last)
    else steps[at] = last
  }
  const rotated = rotateParrotSolves(steps, lesson.id)
  return rotated.map((step, i) =>
    step.kind === 'show' || step.ref ? step : { ...step, ref: { lesson: lesson.id, step: i } },
  )
}

const isSame = (step: LessonStep, { position, line }: SolveStep): boolean =>
  step.kind === 'solve' && String([step.position.black, step.line]) === String([position.black, line])

/** Если шаг solve повторяет показанную в этом же уроке диаграмму один в один, поворачиваем позицию. */
function rotateParrotSolves(steps: LessonStep[], lessonId: string): LessonStep[] {
  const shown: { black: string; white: string; first: string | undefined }[] = []
  return steps.map((step, index) => {
    if (step.kind === 'show') {
      shown.push({
        black: [...step.position.black].sort().join(','),
        white: [...step.position.white].sort().join(','),
        first: step.position.moves[0],
      })
      return step
    }
    if (step.kind !== 'solve' || (!step.position.black.length && !step.position.white.length)) return step
    const black = [...step.position.black].sort().join(',')
    const white = [...step.position.white].sort().join(',')
    const repeatsShown = shown.some(
      (prev) => prev.black === black && prev.white === white && prev.first === step.line[0],
    )
    if (!repeatsShown) return step
    const mentionsColor = /чёрн|бел/i.test(step.task ?? '')
    const seed = lessonId.charCodeAt(0) * 7 + lessonId.charCodeAt(3) * 5 + index * 3 + 1
    return withSymmetricAlternatives(turnStep(step, seed, { keepColors: mentionsColor }))
  })
}

export const problemSteps = (lesson: string): SolveStep[] =>
  sourceProblems(lesson).map((step, i) => onWholeBoard(step, `задачи ${lesson}`, i))

export const sourceProblems = (lesson: string): SolveStep[] =>
  (problems[lesson] ?? []).map((problem, i) => problemStep(problem, { lesson, i }))

function problemStep(
  { size, black, white, line, alternatives, wrong, task, explanation, about, source }: Problem,
  ref: ExerciseRef,
): SolveStep {
  const position = { text: '', size, black, white, moves: [], labels: {}, marks: [] }
  return withSymmetricAlternatives({
    kind: 'solve',
    position,
    line,
    alternatives,
    ...(wrong && { wrong }),
    answers: starter(line),
    task,
    ...(explanation && { explanation }),
    ...(about && { about }),
    ...(source && { source }),
    ref,
  })
}

function extraStep(extra: Extra): LessonStep {
  if (extra.kind !== 'solve') return extra
  const line = extra.position.moves
  return withSymmetricAlternatives({
    kind: 'solve',
    position: extra.position,
    line,
    alternatives: extra.alternatives ?? [],
    answers: extra.answers ?? starter(line),
    task: extra.task,
    ...(extra.explanation && { explanation: extra.explanation }),
  })
}

/** Проверка себя: диаграмма урока, отражённая и с другими цветами. */
function checkStep(lesson: Lesson, check: Check, order: number): SolveStep {
  const position = check.diagram === 'trap' ? lesson.trap! : lesson.diagrams[check.diagram]!
  const line = position.moves.slice(0, check.moves)
  const answers = check.answers ?? starter(line)
  const alternatives = (check.alternatives ?? []).map((alt) => alt.slice(0, check.moves))
  const { goal, explanation } = check
  const why = explanation && { explanation }
  const step: SolveStep = { kind: 'solve', position, line, alternatives, answers, goal, ...why }
  const turned = turnStep(step, lesson.id.charCodeAt(3) * 3 + order * 5 + 1)
  return withSymmetricAlternatives(turned)
}

type Transform = (p: Point) => Point | null

/** Добавляет симметрично тождественные решения, чтобы зеркальный ход никогда не считался ошибкой. */
export function withSymmetricAlternatives(step: SolveStep): SolveStep {
  const { position, line } = step
  if (!line.length) return step
  const { size, black, white, labels } = position
  const [bSet, wSet] = [new Set(black), new Set(white)]
  const known = new Set([line.join(' '), ...step.alternatives.map((alt) => alt.join(' '))])
  const added: MoveText[][] = [...step.alternatives]

  const tryTransform = (tr: Transform) => {
    if (!black.every((p) => bSet.has(tr(p)!)) || !white.every((p) => wSet.has(tr(p)!))) return
    if (!Object.entries(labels).every(([p, text]) => labels[tr(p)!] === text)) return
    const mapped = mapLine(position, line, tr)
    if (!mapped) return
    const firstDiff = mapped.findIndex((mv, idx) => mv !== line[idx])
    if (firstDiff < 0 || mapped[firstDiff]![0] !== step.answers) return
    const key = mapped.join(' ')
    if (!known.has(key)) {
      known.add(key)
      added.push(mapped)
    }
  }

  for (const tr of [...wholeBoardTransforms(size), ...localBoxTransforms(size, black, white)]) {
    tryTransform(tr)
  }
  return added.length === step.alternatives.length ? step : { ...step, alternatives: added }
}

function mapLine(position: Diagram, line: MoveText[], tr: Transform): MoveText[] | null {
  const mapped: MoveText[] = []
  const board = Board.from(position)
  for (const move of line) {
    const [color, pt] = [move[0] as Color, move.slice(1)]
    if (pt === '--') {
      if (!board.play({ color, point: null }).ok) return null
      mapped.push(move)
      continue
    }
    const nextPt = tr(pt)
    if (!nextPt || !board.play({ color, point: nextPt }).ok) return null
    mapped.push(`${color}${nextPt}`)
  }
  return mapped
}

function wholeBoardTransforms(size: number): Transform[] {
  const last = size - 1
  return [1, 2, 3, 4, 5, 6, 7].map((t) => (p: Point) => {
    let [x, y] = coordsOf(p)
    if (t & 1) x = last - x
    if (t & 2) y = last - y
    return t & 4 ? pointAt(y, x) : pointAt(x, y)
  })
}

function localBoxTransforms(size: number, black: Point[], white: Point[]): Transform[] {
  const all = [...black, ...white].map(coordsOf)
  if (!all.length) return []
  const last = size - 1
  const [xs, ys] = [all.map((c) => c[0]), all.map((c) => c[1])]
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const [w, h] = [maxX - minX, maxY - minY]
  const edge = (d: number) => (d <= 3 ? d : 99)
  const [nearL, nearR, nearT, nearB] = [edge(minX), edge(last - maxX), edge(minY), edge(last - maxY)]
  const list: Transform[] = []
  for (let t = 1; t < 8; t++) {
    if (t & 4 && w !== h) continue
    const [nL, nR] = [t & 1 ? nearR : nearL, t & 1 ? nearL : nearR]
    const [nT, nB] = [t & 2 ? nearB : nearT, t & 2 ? nearT : nearB]
    const [fL, fR, fT, fB] = t & 4 ? [nT, nB, nL, nR] : [nL, nR, nT, nB]
    if (fL !== nearL || fR !== nearR || fT !== nearT || fB !== nearB) continue
    list.push((p: Point) => {
      const [x, y] = coordsOf(p)
      let [dx, dy] = [x - minX, y - minY]
      if (t & 1) dx = w - dx
      if (t & 2) dy = h - dy
      if (t & 4) [dx, dy] = [dy, dx]
      const [nx, ny] = [minX + dx, minY + dy]
      return nx >= 0 && ny >= 0 && nx < size && ny < size ? pointAt(nx, ny) : null
    })
  }
  return list
}

/** Та же задача, отражённая и (если условие не называет цвет) с другими цветами. */
export function turnStep(step: SolveStep, seed: number, options: { keepColors?: boolean } = {}): SolveStep {
  const { size, fragment, black, white } = step.position
  const turn = turner(size, seed, options.keepColors)
  const turnLine = (line: MoveText[]) =>
    line.map((move): MoveText =>
      move.endsWith('--')
        ? `${turn.color(move[0] as Color)}--`
        : `${turn.color(move[0] as Color)}${turn.point(move.slice(1))}`,
    )
  const sides = [black.map(turn.point), white.map(turn.point)] as const
  const [first, second] = turn.swaps ? [sides[1], sides[0]] : sides
  const position: Diagram = {
    text: '',
    size,
    ...(fragment && { fragment }),
    black: first,
    white: second,
    moves: [],
    labels: {},
    marks: [],
  }
  return {
    ...step,
    position,
    line: turnLine(step.line),
    alternatives: step.alternatives.map(turnLine),
    ...(step.wrong && { wrong: step.wrong.map(({ line, why }) => ({ line: turnLine(line), why })) }),
    answers: turn.color(step.answers),
  }
}

const starter = (line: MoveText[]) => line[0]![0] as Color

function turner(size: number, seed: number, keepColors = false) {
  const last = size - 1
  const turn = 1 + (seed % 7)
  const swaps = !keepColors && seed % 2 === 1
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
