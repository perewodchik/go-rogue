import type { Color, Move } from '@tropa/go'
import counts from './data/built/problem-counts.json' with { type: 'json' }
import lessonData from './data/built/lessons.json' with { type: 'json' }
import positionData from './data/built/positions.json' with { type: 'json' }
import problemData from './data/built/problems.json' with { type: 'json' }
import programData from './data/built/program.json' with { type: 'json' }
import type { Lesson, MoveText, PlayPosition, Problem, Stage } from './types.ts'

// Данные проверены при сборке, поэтому здесь им верим.
export const lessons = lessonData as unknown as Lesson[]
/** Задачи по урокам. В прогрессе ошибка хранится порядковым номером: порядок держит build/numbers.ts. */
export const problems = problemData as unknown as Record<string, Problem[]>
/** Позиции для игры. Номер в списке хранится в прогрессе. */
export const positions = positionData as unknown as PlayPosition[]
/** Вся программа по ступеням, и готовая часть, и будущая. */
export const program: Stage[] = programData
/** Сколько всего задач собрано по темам. */
export const problemCounts: Record<string, number> = counts

const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]))
export const findLesson = (id: string): Lesson | undefined => byId.get(id)

/** 'Bcd' → чёрные в cd, 'W--' → белые пасуют. */
export function toMove(text: MoveText): Move {
  const point = text.slice(1)
  return { color: text[0] as Color, point: point === '--' ? null : point }
}
