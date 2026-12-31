// Практика на тропе: несколько новых задач подряд. Решили все сами, и дорога идёт дальше.
import { type LifeProblem, lifeByName, loadLifeAnswers, type TasksStop } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { currentStep, finishStep, getSaved, isDone, type RouteStep } from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import { type Desk, nextLabel } from '../../table/index.ts'
import { PracticeNumber } from './Corner.tsx'
import { isSolved, markSolved } from './sets.ts'
import { LifeTable } from './solve.tsx'

export type PracticeStop = TasksStop & Pick<RouteStep, 'district'>

export async function solvePractice(desk: Desk, stop: PracticeStop): Promise<void> {
  const all = stop.tasks.flatMap((name) => lifeByName(name) ?? [])
  const state = getSaved()
  // Ушли на середине: решённое второй раз не спрашиваем. Пришли повторить: вся практика с начала.
  const left = isDone(state, stop.id) ? all : all.filter((problem) => !isSolved(state, problem))
  for (const problem of left.length ? left : all) await solveOne(desk, problem, all)
  await showEnd(desk, stop)
}

/** Подсмотренное решение не в счёт: задачу повторяют сами. */
async function solveOne(desk: Desk, problem: LifeProblem, all: readonly LifeProblem[]): Promise<void> {
  const { t } = i18n.now
  const turns = (await loadLifeAnswers(problem.book)).get(problem.n)!
  for (;;) {
    const table = new LifeTable(desk, problem, turns, {
      number: <PracticeNumber at={all.indexOf(problem) + 1} all={all.length} />,
      foot: () => null,
    })
    const answer = await table.solve()
    if (table.isOwn) markSolved(problem)
    await table.tellSolved(answer, table.isOwn ? t('Дальше') : t('Решить самому'))
    if (table.isOwn) return
  }
}

async function showEnd(desk: Desk, { id, district }: PracticeStop): Promise<void> {
  const { t } = i18n.now
  const isFresh = !isDone(getSaved(), id)
  finishStep(id)
  if (isFresh) {
    desk.cheer()
    markFresh(id)
  }
  const next = isFresh ? currentStep(getSaved()) : undefined
  const answer = await desk.ask({
    mentor: { who: district.teacher },
    title: t('Практика решена'),
    body: t('Рука запоминает быстрее головы. Такие группы теперь узнаете и в партии.'),
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
    ...(next && { alt: t('На тропу') }),
  })
  close({ screen: 'trail' })
  if (next && answer !== 'alt') open({ kind: 'step', step: next.id })
}
