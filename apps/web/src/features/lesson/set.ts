// Подборка с тропы: задачи недавних и давних уроков без подсказок. Ошиблись, задача вернётся в конце.
import { type District, districts, refOf, type TaskName } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { currentStep, exerciseOf, finishStep, getSaved, isDone } from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { disguise, markSolved } from './exercises.ts'
import { nextLabel } from './next-label.ts'
import { runSteps } from './run-steps.ts'

interface TaskSet {
  id: string
  /** Есть у камня на дороге: после него идут дальше. */
  kind?: 'tasks'
  tasks: TaskName[]
}

/** Подборка на ветке. */
export function findSet(id: string): (TaskSet & { district: District }) | null {
  for (const district of districts)
    for (const { stops } of district.branches)
      for (const stop of stops)
        if ('set' in stop && stop.set === id) return { id, tasks: stop.tasks, district }
  return null
}

export async function solveSet(desk: Desk, { teacher }: District, set: TaskSet): Promise<void> {
  const seed = Date.now() % 97
  let left = set.tasks
  let before = 0
  let clean = 0
  while (left.length) {
    const missed: TaskName[] = []
    let at = 0
    const steps = left.flatMap((name, i) => {
      const step = exerciseOf(refOf(name))
      return step ? [disguise(step, seed + before * 3 + i * 5)] : []
    })
    const outcome = await runSteps(steps, {
      desk,
      mentor: teacher,
      before,
      mix: {
        onAnswer(isClean) {
          if (!isClean) missed.push(left[at]!)
          at++
        },
        returns: () => missed.length > 0,
      },
    })
    if (!before) clean = outcome.clean
    before += left.length
    left = missed
  }
  await showEnd(desk, teacher, set, clean)
}

async function showEnd(desk: Desk, who: District['teacher'], set: TaskSet, clean: number): Promise<void> {
  const { t } = i18n.now
  const isFresh = !isDone(getSaved(), set.id)
  finishStep(set.id)
  markSolved(set.tasks.map(refOf))
  if (isFresh) desk.cheer()
  if (isFresh && set.kind) markFresh(set.id)
  const next = set.kind && isFresh ? currentStep(getSaved()) : undefined
  const n = set.tasks.length
  const answer = await desk.ask({
    mentor: { who },
    title: clean === n ? t('Всё с первого раза') : t('Все задачи решены'),
    body: clean === n ? '' : t('С первого раза {k} из {n}', { k: clean, n }),
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
    ...(next && { alt: t('На тропу') }),
  })
  close({ screen: 'trail' })
  if (next && answer !== 'alt') open({ kind: 'step', step: next.id })
}
