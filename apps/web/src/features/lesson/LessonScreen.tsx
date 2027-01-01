import type { District } from '@tropa/content'
import { chooseTasks, currentDistrict, exerciseOf, findStep, getSaved } from '../../model/index.ts'
import { type Activity, close } from '../../nav/index.ts'
import { type Desk, DeskSheet, studyOfDesk, TableScreen, useDesk } from '../../table/index.ts'
import { findTopic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { type KeyboardEvent, useState } from 'react'
import { takeExam } from './exam.tsx'
import { homeOf } from './exercises.ts'
import { teachLesson } from './lesson.tsx'
import { prepareMix, solveMix } from './mix.tsx'
import { solveLessonProblems, solveMistakes, solveTopic } from './problems.tsx'
import { findSet, solveSet } from './set.tsx'

/** Занятия, которые проходят за столом с учителем. */
export type Studies = Extract<Activity, { kind: 'step' | 'problems' | 'set' | 'topic' | 'mistakes' | 'mix' }>
interface Plan {
  district: District
  isLesson?: boolean
  isExam?: boolean
  run(desk: Desk): Promise<void>
}

/** Что делать за столом. null: решать нечего. */
function planOf(activity: Studies): Plan | null {
  const state = getSaved()
  const district = currentDistrict(state)
  switch (activity.kind) {
    case 'step': {
      const stop = findStep(activity.step)!
      if (stop.kind === 'tasks' && stop.exam)
        return {
          district: stop.district,
          isExam: true,
          run: (desk) => takeExam(desk, stop.district, stop.id),
        }
      if (stop.kind === 'tasks')
        return { district: stop.district, run: (desk) => solveSet(desk, stop.district, stop) }
      return { district: stop.district, isLesson: true, run: (desk) => teachLesson(desk, stop) }
    }
    case 'problems':
      return {
        district: homeOf(activity.lesson),
        run: (desk) => solveLessonProblems(desk, activity.lesson),
      }
    case 'set': {
      const found = findSet(activity.set)
      return found && { district: found.district, run: (desk) => solveSet(desk, found.district, found) }
    }
    case 'topic': {
      const topic = findTopic(activity.topic)
      const refs = topic ? chooseTasks(state, topic).filter(exerciseOf) : []
      if (!refs[0]) return null
      return { district: homeOf(refs[0].lesson), run: (desk) => solveTopic(desk, activity.topic, refs) }
    }
    case 'mistakes': {
      const refs = state.fix.filter(exerciseOf)
      return refs.length ? { district, run: (desk) => solveMistakes(desk, district, refs) } : null
    }
    case 'mix': {
      const mix = prepareMix(activity.items)
      return mix.items.length ? { district, run: (desk) => solveMix(desk, district, mix) } : null
    }
  }
}

export function LessonScreen({ activity }: { activity: Studies }) {
  const { t } = useI18n()
  const [plan] = useState(() => planOf(activity))
  const desk = useDesk(async (opened) => (plan ? plan.run(opened) : close()))
  if (!desk || !plan) return null
  const { district, isLesson, isExam } = plan
  const onKey = (event: KeyboardEvent) => {
    const { walk, content } = desk.state.getState()
    if (event.key === 'Backspace' && content.steps) walk?.go(content.steps.at - 1)
  }
  return (
    <TableScreen
      desk={desk}
      district={district}
      leaveLabel={isLesson ? undefined : t('Закончить')}
      onKey={onKey}
      study={isExam ? undefined : () => studyOfDesk(desk, isLesson ? t('Урок') : t('Задача'))}
      teaches
    >
      <DeskSheet desk={desk} />
    </TableScreen>
  )
}
