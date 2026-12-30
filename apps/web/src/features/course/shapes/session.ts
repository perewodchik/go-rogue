// Из чего собраны «Всё вместе» и повторение: формы вперемешку, тему не называем.
import type { Turn } from '../corners/line.ts'
import { SHAPES } from './lessons/index.ts'
import type { Prove, Quiz } from './lesson.ts'
import type { Look } from './shape.ts'

export type ShapeItem = { lesson: string } & ({ kind: 'status'; quiz: Quiz } | { kind: 'prove'; task: Prove })

/** Углы по очереди, цвет через раз: запоминается форма, а не место на доске. */
const TURNS: readonly Turn[] = [0, 3, 5, 6, 1, 7, 2, 4]
export const lookFor = (position: string, round: number): Look => ({
  position,
  turn: TURNS[round % TURNS.length]!,
  color: round % 3 === 1 ? 'W' : 'B',
})
const pick = <T>(list: readonly T[], day: number): T => list[day % list.length]!

/** Повторение: до трёх форм каждого занятия, завтра другие. */
export const shapesFor = (lessons: readonly string[], day: number): ShapeItem[] =>
  SHAPES.filter(({ id }) => lessons.includes(id)).flatMap(({ id, forms }, k) =>
    Array.from({ length: Math.min(3, forms.length) }, (_, i): ShapeItem => {
      const { position, rule } = pick(forms, day + i)
      return { kind: 'status', lesson: id, quiz: { ...lookFor(position, day + i + k), why: rule } }
    }),
  )

/** Соседние позиции из разных занятий. */
const ORDER = [3, 0, 5, 2, 6, 1, 4]
/** Двенадцать позиций: семь узнать, пять доиграть. Каждый день набор другой. */
export function shapeMixFor(day: number): ShapeItem[] {
  const lessons = ORDER.map((_, i) => SHAPES[pick(ORDER, day + i)]!)
  return lessons.flatMap(({ id, quiz }, i): ShapeItem[] => {
    const own = pick(quiz, day + i)
    const status: ShapeItem = {
      kind: 'status',
      lesson: id,
      quiz: { ...own, ...lookFor(own.position, day + i) },
    }
    if (i >= 5) return [status]
    const { id: lesson, prove } = lessons[(i + 3) % lessons.length]!
    const task = pick(prove, day + i)
    return [status, { kind: 'prove', lesson, task: { ...task, ...lookFor(task.position, day + i + 1) } }]
  })
}
