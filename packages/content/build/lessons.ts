// Уроки: материалы Sensei's Library плюс правки, проверки и шаги из build/source.
import type { Diagram, Extra, Lesson } from '../src/types.ts'
import { readDrawing } from './drawing.ts'
import { lessonNames } from './program.ts'
import {
  type ChecksSource,
  type ExtraSource,
  type LessonEdits,
  type OwnLesson,
  readOwn,
  readSenseis,
  type SenseisLesson,
  toDiagram,
} from './sources.ts'

export function buildLessons(): Lesson[] {
  const edits = readOwn<Record<string, LessonEdits>>('edits')
  const extras = readOwn<Record<string, ExtraSource[]>>('extras')
  const checks = readOwn<ChecksSource>('checks')
  const lessons = readSenseis<SenseisLesson[]>('lessons').map((source): Lesson => ({
    id: source.id,
    title: source.title,
    skill: source.skill,
    idea: source.idea,
    diagrams: source.diagrams.map(({ text, sgf }) => toDiagram(text, sgf)),
    trap: source.trap && toDiagram(source.trap.text, source.trap.sgf),
    checks: checks[source.id] ?? [],
    extras: [],
    sources: source.pages,
  }))
  const own = readOwn<OwnLesson[]>('own-lessons')
  lessons.push(...own.map((item) => toLesson(item, checks)))
  lessons.sort((a, b) => a.id.localeCompare(b.id))
  for (const { id, extras: steps } of own) extras[id] = steps
  for (const lesson of lessons) applyEdits(lesson, edits[lesson.id] ?? {})
  // Шаги ссылаются на диаграммы по исходным номерам, поэтому лишние убираем в конце.
  for (const lesson of lessons)
    lesson.extras = (extras[lesson.id] ?? []).map((step) => toExtra(step, lesson, lessons))
  for (const lesson of lessons) {
    const drop = edits[lesson.id]?.drop ?? []
    lesson.diagrams = lesson.diagrams.filter((_, i) => !drop.includes(i))
  }
  return lessons
}

function toLesson({ id, idea, diagrams, trap, sources = [] }: OwnLesson, checks: ChecksSource): Lesson {
  const name = lessonNames().get(id)
  if (!name) throw new Error(`Урока ${id} нет в программе`)
  return {
    id,
    ...name,
    idea,
    diagrams: diagrams.map(readDrawing),
    trap: trap ? readDrawing(trap) : null,
    checks: checks[id] ?? [],
    extras: [],
    sources,
  }
}

function applyEdits(
  lesson: Lesson,
  { idea, draw = {}, moves = {}, texts = {}, unmark = {}, territory = [], count = {} }: LessonEdits,
) {
  if (idea) lesson.idea = idea
  const at = (key: string): Diagram | null =>
    key === 'trap' ? lesson.trap : (lesson.diagrams[Number(key)] ?? null)
  for (const [key, drawing] of Object.entries(draw)) {
    const drawn = readDrawing({ ...drawing, text: texts[key] ?? at(key)?.text ?? '' })
    if (key === 'trap') lesson.trap = drawn
    else lesson.diagrams[Number(key)] = drawn
  }
  for (const [key, line] of Object.entries(moves)) at(key)!.moves = line
  for (const [key, text] of Object.entries(texts)) at(key)!.text = text
  for (const [key, points] of Object.entries(unmark))
    at(key)!.marks = at(key)!.marks.filter((point) => !points.includes(point))
  for (const i of territory) lesson.diagrams[i]!.territory = true
  for (const [key, known] of Object.entries(count)) at(key)!.count = known
}

function toExtra(step: ExtraSource, lesson: Lesson, lessons: Lesson[]): Extra {
  const position = positionOf(step, lesson, lessons)
  const { answers, alternatives, explanation = '', question = '' } = step
  switch (step.kind) {
    case 'show':
      return { kind: 'show', position }
    case 'solve':
      return {
        kind: 'solve',
        position,
        ...(answers && { answers }),
        ...(alternatives && { alternatives }),
        task: step.task!,
        ...(explanation && { explanation }),
      }
    case 'choice': {
      const { before = [], options = [], right = 0 } = step
      return { kind: 'choice', position, before, question, options, right, explanation }
    }
    case 'dead':
      return { kind: 'dead', position, dead: step.dead!, question, explanation }
    case 'count':
      return {
        kind: 'count',
        position,
        ...(step.counting && { counting: step.counting }),
        ...(step.side && { side: step.side }),
        ...(step.lead && { lead: step.lead }),
        ...(step.spare !== undefined && { spare: step.spare }),
        ...(step.dead && { dead: step.dead }),
        ...(step.task && { task: step.task }),
        ...(step.given && { given: step.given }),
        ...(explanation && { explanation }),
      }
  }
}

function positionOf(step: ExtraSource, lesson: Lesson, lessons: Lesson[]): Diagram {
  const {
    from,
    without = [],
    text = '',
    size = 9,
    black = [],
    white = [],
    labels = {},
    moves = [],
    count,
  } = step
  if (step.rows || step.problem) {
    const { rows, problem, parts } = step
    return readDrawing({ text, rows, problem, moves, parts, count })
  }
  const own: Diagram = { text, size, black, white, moves, labels, marks: [] }
  if (!from) return own
  const { diagrams, trap } = from.lesson ? lessons.find(({ id }) => id === from.lesson)! : lesson
  const base = [...diagrams, ...(trap ? [trap] : [])][from.diagram]!
  const keep = (points: string[]) => points.filter((point) => !without.includes(point))
  const needsLabels =
    !Object.keys(labels).length && step.kind === 'choice' && /\b[abcd]\b/.test(step.question ?? '')
  return {
    ...own,
    text: base.text,
    size: base.size,
    ...(base.fragment && { fragment: true }),
    ...(needsLabels && { labels: base.labels }),
    black: keep(base.black),
    white: keep(base.white),
    ...(count && { count }),
  }
}
