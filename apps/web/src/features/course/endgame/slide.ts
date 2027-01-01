// Слайд разбора: доска и ходы к словам.
import type { Idea } from './lesson.ts'
import { boardOf, positionOf, split } from './table.ts'

/** Ходы разбора: чья очередь начать и сколько ходов показать. */
export function slideOf({ position, first, steps }: Idea): { setup: string; line: string } {
  const own = positionOf({ position })
  const line = first && own.price ? own.price[first === 'B' ? 'black' : 'white'] : own.line
  return {
    setup: boardOf(own, first),
    line: split(line)
      .slice(0, steps.length - 1)
      .join(' '),
  }
}
