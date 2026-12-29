// Задачи подряд. Стрелками у номера ходят в любую сторону, а когда решена вся сотня, её итог.
import { type LifeProblem, loadLifeAnswers } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { close } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { findLife, isSolved, lifeAfter, markSolved, nextLife, setOf } from './sets.ts'
import { LifeTable } from './solve.tsx'

export async function solveSet(desk: Desk, first: number): Promise<void> {
  const { t } = i18n.now
  const answers = await loadLifeAnswers()
  let n = first
  for (;;) {
    const leave = new AbortController()
    let wanted: number | null = null
    const goTo = (to: number) => {
      wanted = to
      leave.abort()
    }
    const problem = findLife(n)
    const next = await desk.within(leave.signal, async () => {
      const table = new LifeTable(desk, problem, answers.get(n)!, goTo)
      const answer = await table.solve()
      const isNew = table.isOwn && !isSolved(getSaved(), problem)
      if (table.isOwn) markSolved(n)
      const isSetDone = isNew && setOf(n).every((own) => isSolved(getSaved(), own))
      const chosen = await table.tellSolved(answer, isSetDone ? t('Итог сотни') : t('Дальше'))
      if (chosen === 'alt') return n
      if (isSetDone) return tellSet(desk, problem)
      return (nextLife(getSaved(), n) ?? lifeAfter(n)).n
    })
    n = wanted ?? next ?? n
  }
}

/** Сотня решена: что дальше. */
async function tellSet(desk: Desk, { n }: LifeProblem): Promise<number> {
  const { t } = i18n.now
  const next = nextLife(getSaved(), n)
  desk.cheer()
  await desk.ask({
    mentor: { who: 'enso' },
    title: t('Сотня решена!'),
    body: t('Все решили сами. Так держать.'),
    pinned: true,
    go: next ? t('Следующая сотня') : t('К списку задач'),
    onward: true,
  })
  if (!next) {
    close()
    return n
  }
  return next.n
}
