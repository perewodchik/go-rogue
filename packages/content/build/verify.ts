// Каждая позиция проверяется доской из go: камни стоят по правилам, ходы возможны, ссылки ведут куда надо.
import { Board, type Color, coordsOf, isPoint } from '@tropa/go'
import { askedPoints, countedPoints, countingOf } from '../src/counts.ts'
import type { Diagram, Extra, Lesson, MoveText, PlayPosition, Problem } from '../src/types.ts'

export type Report = (problem: string) => void
type Setup = Pick<Diagram, 'size' | 'black' | 'white'>

function verifySetup(where: string, { size, black, white }: Setup, report: Report): Board {
  const stones = [...black, ...white]
  for (const point of stones)
    if (!isPoint(point, size)) report(`${where}: пункта ${point} нет на доске ${size}`)
  if (new Set(stones).size !== stones.length) report(`${where}: два камня на одном пункте`)
  const board = Board.from({ size, black, white })
  for (const point of stones)
    if (!board.liberties(point).length) report(`${where}: у камня ${point} нет дыханий`)
  return board
}

export function verifyLine(where: string, setup: Setup, moves: MoveText[], report: Report): Board {
  const board = verifySetup(where, setup, report)
  moves.forEach((move, i) => {
    const point = move.slice(1)
    if (point !== '--' && !isPoint(point, setup.size)) return report(`${where}: ход ${i + 1} мимо доски`)
    const played = board.play({ color: move[0] as Color, point: point === '--' ? null : point })
    if (!played.ok) report(`${where}: ход ${i + 1} ${move} невозможен (${played.why})`)
  })
  return board
}

export function verifyDiagram(where: string, diagram: Diagram, report: Report): Board {
  for (const point of [...Object.keys(diagram.labels), ...diagram.marks])
    if (coordsOf(point).some((at) => at < 0 || at >= diagram.size))
      report(`${where}: метка ${point} мимо доски`)
  return verifyLine(where, diagram, diagram.moves, report)
}

export function verifyLessons(lessons: Lesson[], report: Report): void {
  for (const { id, diagrams, trap, checks, extras } of lessons) {
    diagrams.forEach((diagram, i) => verifyDiagram(`урок ${id}, диаграмма ${i}`, diagram, report))
    if (trap) verifyDiagram(`урок ${id}, частая ошибка`, trap, report)
    checks.forEach((check, i) => {
      const source = check.diagram === 'trap' ? trap : diagrams[check.diagram]
      if (!source || source.moves.length < check.moves)
        report(`урок ${id}, проверка ${i}: нет стольких ходов`)
    })
    extras.forEach((step, i) => {
      const where = `урок ${id}, шаг ${i}`
      const board = verifyDiagram(where, step.position, report)
      if (step.kind === 'solve' && !step.position.moves.length) report(`${where}: нет решения`)
      if (step.kind === 'solve')
        for (const line of step.alternatives ?? []) verifyLine(where, step.position, line, report)
      if (step.kind === 'choice') {
        verifyLine(where, step.position, step.before, report)
        if (!step.options[step.right]) report(`${where}: нет верного ответа`)
      }
      if (step.kind === 'dead' && step.dead.some((point) => !board.at(point)))
        report(`${where}: мёртвый камень не стоит на доске`)
      if (step.kind === 'count') verifyCount(where, step, report)
    })
  }
}

/** Куски подсказки вместе дают ровно то, о чём спрашивают. */
function verifyCount(where: string, step: Extra & { kind: 'count' }, report: Report): void {
  const { side, dead = [], position } = step
  const { parts, count } = position
  if (!step.task && count?.komi === undefined) report(`${where}: у оконченной партии нет коми`)
  if (dead.some((point) => !Board.from(position).at(point)))
    report(`${where}: мёртвый камень не стоит на доске`)
  if (Object.values(askedPoints(step)).some((points) => points <= 0)) report(`${where}: спрашивать не о чем`)
  if (!parts) return
  const points = countedPoints(step)
  const taken = countingOf(step) === 'territory' ? count?.prisoners : undefined
  const sides: readonly Color[] = side ? [side] : ['B', 'W']
  const all = sides.reduce((sum, color) => sum + points[color] - (taken?.[color] ?? 0), 0)
  const told = Object.values(parts).reduce((sum, part) => sum + part, 0)
  if (told !== all) report(`${where}: куски дают ${told}, а на доске ${all}`)
}

export function verifyProblems(problems: Record<string, Problem[]>, lessons: Lesson[], report: Report): void {
  for (const [lesson, list] of Object.entries(problems)) {
    if (!lessons.some(({ id }) => id === lesson)) report(`задачи к уроку ${lesson}, а его нет`)
    for (const problem of list)
      for (const line of [problem.line, ...problem.alternatives]) {
        if (!line.length) report(`задача ${problem.id}: нет решения`)
        verifyLine(`задача ${problem.id}`, problem, line, report)
      }
    for (const { id, wrong = [], line, alternatives, ...position } of list)
      for (const known of wrong) {
        verifyLine(`задача ${id}, ошибка`, position, known.line, report)
        if (
          [line, ...alternatives].some((right) =>
            known.line.every((move, i) => !right[i] || right[i] === move),
          )
        )
          report(`задача ${id}: ошибка повторяет решение`)
      }
  }
}

export function verifyPositions(positions: PlayPosition[], lessons: Lesson[], report: Report): void {
  for (const { title, lesson, black, white } of positions) {
    verifySetup(`позиция «${title}»`, { size: 9, black, white }, report)
    if (!lessons.some((known) => known.title === lesson)) report(`позиция «${title}»: нет урока «${lesson}»`)
  }
}
