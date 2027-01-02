// Подборка с тропы: задачи недавних и давних уроков без подсказок.
// Ошиблись, задача вернётся в конце, но только раз.
import { type District, districts, findTopic, refOf, type TaskName, topicOfLesson } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { currentStep, exerciseOf, finishStep, getSaved, isDone } from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import { type Desk, nextLabel } from '../../table/index.ts'
import { disguise, markSolved } from './exercises.ts'
import { TopicList } from './MixSummary.tsx'
import { runSteps } from './run-steps.ts'
import { manualPage } from './teaching.ts'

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
  await showEnd(desk, teacher, set, !missed.length)
}

async function showEnd(desk: Desk, who: District['teacher'], set: TaskSet, isClean: boolean): Promise<void> {
  const { t } = i18n.now
  const isFresh = !isDone(getSaved(), set.id)
  finishStep(set.id)
  markSolved(set.tasks.map(refOf))
  if (isFresh) desk.cheer()
  if (isFresh && set.kind) markFresh(set.id)
  const next = set.kind && isFresh ? currentStep(getSaved()) : undefined
  const lessons = new Set(set.tasks.map((name) => refOf(name).lesson))
  const topics = new Set([...lessons].map(topicOfLesson).filter((topic) => !!topic))
  const answer = await desk.ask({
    mentor: { who },
    title: isClean ? t('Всё с первого раза') : t('Все задачи решены'),
    body: t('Темы этих задач. Нажмите, чтобы открыть страницу справочника.'),
    foot: (choose) => <TopicList topics={[...topics]} onRead={(id) => choose(`page:${id}`)} />,
    pinned: true,
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
  })
  const page = typeof answer === 'string' && answer.startsWith('page:') && findTopic(answer.slice(5))
  if (page) return close(manualPage(page))
  close({ screen: 'trail' })
  if (next) open({ kind: 'step', step: next.id })
}
