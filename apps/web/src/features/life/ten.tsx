// Задачи подряд. По номерам под заданием ходят в любую сторону, а в конце десятки её итог.
import { type LifeProblem, loadLifeAnswers } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { close } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { LifeTable } from './solve.tsx'
import { TenRow } from './TenRow.tsx'
import { findLife, fixedIn, lifeAfter, markOf, markSolved, nextLife, tenOf } from './tens.ts'

export async function solveTen(desk: Desk, first: number): Promise<void> {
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
    const foot = () => <TenRow at={n} onPick={goTo} />
    const next = await desk.within(leave.signal, async () => {
      const table = new LifeTable(desk, problem, answers.get(n)!, foot)
      const answer = await table.solve()
      const isNew = !markOf(getSaved(), problem)
      markSolved(n, table.isClean)
      const isTenDone = isNew && tenOf(n).every((own) => markOf(getSaved(), own))
      const chosen = await table.tellSolved(answer, isTenDone ? t('Итог десятки') : t('Дальше'))
      if (chosen === 'alt') return n
      if (isTenDone) return tellTen(desk, problem, foot)
      return (nextLife(getSaved(), n) ?? lifeAfter(n)).n
    })
    n = wanted ?? next ?? n
  }
}

/** Десятка решена: сколько с первого раза и что дальше. */
async function tellTen(desk: Desk, { n }: LifeProblem, foot: () => React.ReactNode): Promise<number> {
  const { t } = i18n.now
  const ten = tenOf(n)
  const fixed = fixedIn(getSaved(), ten)
  const next = nextLife(getSaved(), n)
  desk.cheer()
  const chosen = await desk.ask({
    mentor: { who: fixed.length ? 'ryoko' : 'enso' },
    title: t('Десятка решена!'),
    body: fixed.length
      ? t('С первого раза: {k} из {n}. Остальные отмечены половинкой, их стоит решить ещё раз.', {
          k: ten.length - fixed.length,
          n: ten.length,
        })
      : t('Все с первого раза. Так держать.'),
    foot,
    pinned: true,
    ...(fixed.length > 0 && { alt: t('Решить их ещё раз') }),
    go: next ? t('Следующая десятка') : t('К списку задач'),
    onward: true,
  })
  if (chosen === 'alt') return fixed[0]!.n
  if (!next) {
    close()
    return n
  }
  return next.n
}
