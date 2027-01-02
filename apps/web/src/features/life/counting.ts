// Что говорим, когда решена вся секция.
import type { LifeProblem } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { partOf, sectionOf } from './parts.ts'
import { solvedIn } from './sets.ts'

/** Секция решена, а с ней, бывает, и вся часть. */
export function doneTitle({ book, n }: LifeProblem): string {
  const { t } = i18n.now
  const part = partOf(book, n)
  const { a, b } = sectionOf(book, n)
  const isPartDone = solvedIn(getSaved(), part.problems) === part.problems.length
  return isPartDone ? t('Часть {n} решена!', { n: part.no }) : t('Задачи {a}–{b} решены!', { a, b })
}
