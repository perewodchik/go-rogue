// Сборники для страницы «Практика»: на какой задаче остановились и сколько решено в каждой части.
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import type { Saved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import { nextLife, rangeOf, sets, solvedIn } from './sets.ts'
import { bookWords, goalText } from './words.ts'

/** Сборник без сотен делим на части помельче: в нём полторы сотни задач. */
const PART = 30

const solve = ({ book, n }: LifeProblem) => open({ kind: 'life', book, problem: n })

/** Цвет сборника: шапка карточки и заливка закладок. */
export const DECK_COLORS: Record<LifeBookId, string> = { senseis: '#b04455', cho: '#2f7a68' }

/** Части сборника: у каждой своя закладка. */
export function partsOf(book: LifeBookId) {
  const [first, ...others] = sets[book]
  if (others.length) return sets[book].map((problems) => ({ problems, ...rangeOf(problems) }))
  return Array.from({ length: Math.ceil(first!.length / PART) }, (_, i) => {
    const problems = first!.slice(i * PART, (i + 1) * PART)
    return { problems, a: problems[0]!.n, b: problems.at(-1)!.n }
  })
}

function deckOf(state: Saved, book: LifeBookId) {
  const all = lifeBooks[book]
  const next = nextLife(state, book)
  const shown = next ?? all[0]!
  const { heading, about } = bookWords(book)
  return {
    id: book,
    color: DECK_COLORS[book],
    title: heading,
    about,
    done: solvedIn(state, all),
    of: all.length,
    /** Верхняя карточка: следующая нерешённая. Решено всё: первая. */
    next: {
      ...{ n: shown.n, position: diagramOf(shown) },
      ...(!shown.target && { goal: goalText(shown) }),
    },
    isOver: !next,
    solveNext: () => solve(shown),
    openList: () => go({ screen: 'drills', life: book }),
    parts: partsOf(book).map(({ problems, a, b }) => {
      const left = nextLife(state, book, a - 1)
      return {
        ...{ a, b, done: solvedIn(state, problems), of: problems.length },
        /** Первая нерешённая этой части, а если таких нет, её начало. */
        solve: () => solve(left && problems.includes(left) ? left : problems[0]!),
      }
    }),
  }
}
export const lifeDecks = (state: Saved) => [deckOf(state, 'senseis'), deckOf(state, 'cho')]
export type LifeDeck = ReturnType<typeof deckOf>
