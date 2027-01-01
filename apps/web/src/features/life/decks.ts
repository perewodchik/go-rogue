// Сборники для страницы «Практика»: название, сколько решено и верхние карточки колоды.
import { type LifeBookId, lifeBooks } from '@tropa/content'
import type { Saved } from '../../model/index.ts'
import { go } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import { isSolved, nextLife, solvedIn } from './sets.ts'
import { bookWords } from './words.ts'

const CARDS = 3

function deckOf(state: Saved, book: LifeBookId) {
  const all = lifeBooks[book]
  const next = nextLife(state, book) ?? all[0]!
  const left = all.filter((problem) => problem.n >= next.n && !isSolved(state, problem))
  const { heading, about } = bookWords(book)
  return {
    id: book,
    title: heading,
    about,
    done: solvedIn(state, all),
    of: all.length,
    cards: (left.length < CARDS ? all : left).slice(0, CARDS).map(diagramOf),
    open: () => go({ screen: 'drills', life: book }),
  }
}
export const lifeDecks = (state: Saved) => [deckOf(state, 'senseis'), deckOf(state, 'cho')]
export type LifeDeck = ReturnType<typeof deckOf>
