// Сборники для страницы «Практика»: обложка и сколько решено.
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import type { Saved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { parts } from './parts.ts'
import { shareOf, solvedIn } from './sets.ts'
import { bookWords } from './words.ts'

/** Картинка на обложке: камень в атари и два глаза. */
const COVERS = { senseis: 'atari', cho: 'eyes' } as const satisfies Record<LifeBookId, string>

export const solveLife = ({ book, n }: LifeProblem) => open({ kind: 'life', book, problem: n })

function deckOf(state: Saved, book: LifeBookId) {
  const all = lifeBooks[book]
  const { heading, author } = bookWords(book)
  return {
    id: book,
    cover: COVERS[book],
    author,
    title: heading,
    done: solvedIn(state, all),
    of: all.length,
    parts: parts[book].map(({ problems }) => shareOf(state, problems)),
    open: () => go({ screen: 'drills', life: book }),
  }
}
export const lifeDecks = (state: Saved) => [deckOf(state, 'senseis'), deckOf(state, 'cho')]
