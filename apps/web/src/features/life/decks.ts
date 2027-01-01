// Сборники для страницы «Практика»: на какой задаче остановились и сколько решено.
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import type { Saved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import { parts } from './parts.ts'
import { placeIn, shareOf, solvedIn } from './sets.ts'
import { bookWords } from './words.ts'

/** Цвет сборника: полоса сверху карточки. */
const COLORS: Record<LifeBookId, string> = { senseis: '#b04455', cho: '#2f7a68' }

export const solveLife = ({ book, n }: LifeProblem) =>
  open({ kind: 'life', book, problem: n, inSections: true })

function deckOf(state: Saved, book: LifeBookId) {
  const all = lifeBooks[book]
  const { heading, author } = bookWords(book)
  return {
    id: book,
    color: COLORS[book],
    author,
    title: heading,
    done: solvedIn(state, all),
    of: all.length,
    /** Сверху первая новая. Решено всё: первая. */
    position: diagramOf(placeIn(state, book).next ?? all[0]!),
    parts: parts[book].map(({ problems }) => shareOf(state, problems)),
    open: () => go({ screen: 'drills', life: book }),
  }
}
export const lifeDecks = (state: Saved) => [deckOf(state, 'senseis'), deckOf(state, 'cho')]
