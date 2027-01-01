// Какими порциями считают решённое за столом: сотнями, как в таблице, или секциями по двадцать пять.
import type { LifeProblem } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { partOf, sectionOf, see } from './parts.ts'
import { isWhole, setOf, solvedIn } from './sets.ts'

interface DoneWords {
  /** Кнопка под последней задачей. */
  button: string
  title: string
  /** Дальше, если ещё есть что решать. */
  go: string
}
export interface Counting {
  setOf(problem: LifeProblem): readonly LifeProblem[]
  doneWords(problem: LifeProblem): DoneWords
  /** Сели за задачу. */
  onOpen?(problem: LifeProblem): void
}

export const byHundreds: Counting = {
  setOf,
  doneWords(problem) {
    const { t } = i18n.now
    return {
      button: isWhole(problem) ? t('Посмотреть итог') : t('Итог сотни'),
      title: isWhole(problem) ? t('Сборник решён!') : t('Сотня решена!'),
      go: t('Следующая сотня'),
    }
  },
}

export const bySections: Counting = {
  setOf: ({ book, n }) => sectionOf(book, n).problems,
  doneWords({ book, n }) {
    const { t } = i18n.now
    const part = partOf(book, n)
    const { a, b } = sectionOf(book, n)
    const isPartDone = solvedIn(getSaved(), part.problems) === part.problems.length
    return {
      button: t('Посмотреть итог'),
      title: isPartDone ? t('Часть {n} решена!', { n: part.no }) : t('Задачи {a}–{b} решены!', { a, b }),
      go: t('Дальше'),
    }
  },
  onOpen: ({ book, n }) => see(book, n),
}
