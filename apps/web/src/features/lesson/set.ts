// Подборка с тропы: задачи недавних и давних уроков без подсказок.
// Ошиблись, задача вернётся в конце, но только раз.
import { type District, districts, refOf, type TaskName } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { currentStep, exerciseOf, finishStep, getSaved, isDone } from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import { type Desk, nextLabel } from '../../table/index.ts'
import { disguise, markSolved } from './exercises.ts'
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
  const tasks = set.tasks.filter((name) => exerciseOf(refOf(name)))
  /** Решает задачи с этих мест и говорит, где ошиблись. */
  const pass = async (places: number[], isRepeat: boolean) => {
    const missed: number[] = []
    let k = 0
    const steps = places.map((place, i) =>
      disguise(exerciseOf(refOf(tasks[place]!))!, seed + (isRepeat ? tasks.length * 3 : 0) + i * 5),
    )
    await runSteps(steps, {
      desk,
      mentor: teacher,
      stop: set.id,
      ...(isRepeat && { repeat: { places, count: tasks.length } }),
      mix: {
        onAnswer(isClean) {
          if (!isClean) missed.push(places[k]!)
          k++
        },
        returns: () => !isRepeat && missed.length > 0,
      },
    })
    return missed
  }
  const missed = await pass([...tasks.keys()], false)
  // Повтор один. Что и в нём не вышло сразу, остаётся в «Практике», а не крутится без конца.
  if (missed.length) await pass(missed, true)
  await showEnd(desk, teacher, set, tasks.length - missed.length)
}

async function showEnd(desk: Desk, who: District['teacher'], set: TaskSet, clean: number): Promise<void> {
  const { t } = i18n.now
  const isFresh = !isDone(getSaved(), set.id)
  finishStep(set.id)
  markSolved(set.tasks.map(refOf))
  if (isFresh) desk.cheer()
  if (isFresh && set.kind) markFresh(set.id)
  const next = set.kind && isFresh ? currentStep(getSaved()) : undefined
  const n = set.tasks.filter((name) => exerciseOf(refOf(name))).length
  await desk.ask({
    mentor: { who },
    title: clean === n ? t('Всё с первого раза') : t('Все задачи решены'),
    body: clean === n ? '' : t('С первого раза {k} из {n}', { k: clean, n }),
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
  })
  close({ screen: 'trail' })
  if (next) open({ kind: 'step', step: next.id })
}
