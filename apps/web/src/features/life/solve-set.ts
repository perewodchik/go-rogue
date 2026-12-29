// Задачи подряд. Стрелками у номера ходят в любую сторону, а в конце серии её итог.
import { type LifeProblem, loadLifeAnswers } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { close } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { findLife, fixedIn, lifeAfter, markOf, markSolved, nextLife, setOf } from './sets.ts'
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
      const isNew = !markOf(getSaved(), problem)
      markSolved(n, table.isClean)
      const isSetDone = isNew && setOf(n).every((own) => markOf(getSaved(), own))
      const chosen = await table.tellSolved(answer, isSetDone ? t('Итог серии') : t('Дальше'))
      if (chosen === 'alt') return n
      if (isSetDone) return tellSet(desk, problem)
      return (nextLife(getSaved(), n) ?? lifeAfter(n)).n
    })
    n = wanted ?? next ?? n
  }
}

/** Серия решена: сколько решили сами и что дальше. */
async function tellSet(desk: Desk, { n }: LifeProblem): Promise<number> {
  const { t } = i18n.now
  const set = setOf(n)
  const fixed = fixedIn(getSaved(), set)
  const next = nextLife(getSaved(), n)
  desk.cheer()
  const chosen = await desk.ask({
    mentor: { who: fixed.length ? 'ryoko' : 'enso' },
    title: t('Серия решена!'),
    body: fixed.length
      ? t('Решили сами: {k} из {n}. У остальных галочка без заливки: там вы смотрели решение.', {
          k: set.length - fixed.length,
          n: set.length,
        })
      : t('Все решили сами. Так держать.'),
    pinned: true,
    ...(fixed.length > 0 && { alt: t('Решить их самому') }),
    go: next ? t('Следующая серия') : t('К списку задач'),
    onward: true,
  })
  if (chosen === 'alt') return fixed[0]!.n
  if (!next) {
    close()
    return n
  }
  return next.n
}
