// Сборники для страницы «Практика»: на какой задаче остановились и сколько решено.
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import type { Saved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import { partOf, parts } from './parts.ts'
import { placeIn, solvedIn } from './sets.ts'
import { bookWords, goalText } from './words.ts'

/** Цвет сборника: шапка карточки, на странице сборника открытая часть и решённое. */
export const COLORS: Record<LifeBookId, string> = { senseis: '#b04455', cho: '#2f7a68' }

export const solveLife = ({ book, n }: LifeProblem) =>
  open({ kind: 'life', book, problem: n, inSections: true })

function deckOf(state: Saved, book: LifeBookId) {
  const all = lifeBooks[book]
  const { next } = placeIn(state, book)
  const shown = next ?? all[0]!
  const { heading, about } = bookWords(book)
  return {
    id: book,
    color: COLORS[book],
    title: heading,
    about,
    done: solvedIn(state, all),
    of: all.length,
    /** Верхняя карточка: первая новая. Решено всё: первая. */
    next: {
      ...{ n: shown.n, position: diagramOf(shown) },
      ...(!shown.target && { goal: goalText(shown) }),
    },
    part: { at: partOf(book, shown.n).no, of: parts[book].length },
    isOver: !next,
    solveNext: () => solveLife(shown),
    openList: () => go({ screen: 'drills', life: book }),
  }
}
export const lifeDecks = (state: Saved) => [deckOf(state, 'senseis'), deckOf(state, 'cho')]
