// Задачи подряд. Стрелками у номера ходят в любую сторону, а когда решена вся сотня, её итог.
import { type LifeProblem, loadLifeAnswers } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { close } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { ProblemNumber } from './Corner.tsx'
import { SetProgress } from './SetProgress.tsx'
import { isSolved, isWhole, lifeAfter, markSolved, nextLife, setOf } from './sets.ts'
import { LifeTable } from './solve.tsx'

export async function solveSet(desk: Desk, first: LifeProblem): Promise<void> {
  const { t } = i18n.now
  const answers = await loadLifeAnswers(first.book)
  let problem = first
  for (;;) {
    const leave = new AbortController()
    let wanted: LifeProblem | null = null
    const goTo = (to: LifeProblem) => {
      wanted = to
      leave.abort()
    }
    const { book, n } = problem
    const next = await desk.within(leave.signal, async () => {
      const table = new LifeTable(desk, problem, answers.get(n)!, {
        number: <ProblemNumber problem={problem} onPick={goTo} />,
        foot: () => <SetProgress at={problem} />,
      })
      const answer = await table.solve()
      const isNew = table.isOwn && !isSolved(getSaved(), problem)
      if (table.isOwn) markSolved(problem)
      const isSetDone = isNew && setOf(problem).every((own) => isSolved(getSaved(), own))
      // Посмотрели решение: задача не засчитана, пока не повторят сами.
      const chosen = await table.tellSolved(
        answer,
        isSetDone ? (isWhole(problem) ? t('Посмотреть итог') : t('Итог сотни')) : t('Дальше'),
        table.isOwn ? undefined : t('Ещё раз'),
      )
      if (chosen === 'alt') return problem
      if (isSetDone) return tellSet(desk, problem)
      return nextLife(getSaved(), book, n) ?? lifeAfter(problem)
    })
    problem = wanted ?? next ?? problem
  }
}

/** Таблица решена: что дальше. */
async function tellSet(desk: Desk, problem: LifeProblem): Promise<LifeProblem> {
  const { t } = i18n.now
  const next = nextLife(getSaved(), problem.book, problem.n)
  desk.cheer()
  await desk.ask({
    mentor: { who: 'enso' },
    title: isWhole(problem) ? t('Сборник решён!') : t('Сотня решена!'),
    body: t('Все решили сами. Так держать.'),
    pinned: true,
    go: next ? t('Следующая сотня') : t('К списку задач'),
    onward: true,
  })
  if (!next) {
    close()
    return problem
  }
  return next
}
