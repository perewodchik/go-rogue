// Тема растёт вместе с тропой: уроки района входят в неё, когда человек в этот район пришёл.
import { route, type Topic } from '@tropa/content'
import type { Saved } from '../saved/types.ts'

/** Чайная и рынок это одно начало: их уроки в теме видны сразу. */
const START_CHAPTERS = 1

/** Тема без уроков и задач из районов, которые ещё впереди: иначе они не дали бы взять ступень. */
export function reachedPart(state: Saved, topic: Topic): Topic {
  const isReached = (lesson: string): boolean => {
    const district = route.find((step) => step.id === lesson)?.district
    if (!district || district.chapter <= START_CHAPTERS) return true
    return district.steps.some((step) => state.done[step.id])
  }
  return { ...topic, lessons: topic.lessons.filter(isReached), problems: topic.problems.filter(isReached) }
}
