// Из чего собраны «Всё вместе» и повторение: линии по памяти и вопросы, без названия темы.
import { CHOICE, LINES } from './lessons/index.ts'
import type { Part, Question, Turn } from './line.ts'
import { TURNS } from './Rounds.tsx'

export type Item = { lesson: string } & (
  | { kind: 'line'; part: Part; turn: Turn; isSwapped: boolean }
  | { kind: 'ask'; question: Question; isWhole: boolean }
)

/** Линии занятий по порядку. day меняет углы: завтра та же линия стоит в другом месте. */
export const linesFor = (lessons: readonly string[], day: number): Item[] =>
  LINES.filter(({ id }) => lessons.includes(id))
    .flatMap(({ id, parts }) => parts.map((part) => ({ lesson: id, part })))
    .map((own, i) => ({
      ...own,
      kind: 'line',
      turn: TURNS[(day + i) % TURNS.length]!,
      isSwapped: (day + i) % 2 === 0,
    }))

const pick = <T>(list: readonly T[], day: number): T => list[day % list.length]!

/** Похожие занятия стоят в этом порядке не рядом: линию приходится узнавать, а не продолжать. */
const ORDER = [3, 0, 5, 1, 4, 2]

/** Двенадцать позиций: шесть линий, три ошибки соперника и три выбора. Каждый день набор другой. */
export function mixFor(day: number): Item[] {
  const lessons = ORDER.map((_, i) => LINES[pick(ORDER, day + i)]!)
  return lessons.flatMap(({ id }, i): Item[] => {
    // У занятия с двумя линиями берём одну, через день другую.
    const line = pick(linesFor([id], day + i), day)
    const shift = Math.floor(i / 2)
    if (i % 2)
      return [
        line,
        { kind: 'ask', lesson: CHOICE.id, question: pick(CHOICE.boards, day + shift), isWhole: true },
      ]
    // Ошибка соперника не из соседних занятий.
    const { id: lesson, slips } = lessons[(i + 3) % lessons.length]!
    return [line, { kind: 'ask', lesson, question: pick(slips, day), isWhole: false }]
  })
}
