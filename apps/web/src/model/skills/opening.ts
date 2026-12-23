// Где откроется тема, до которой человек ещё не дошёл, или её продолжение.
import { type District, districts, type Topic } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import type { Saved } from '../saved/types.ts'
import { currentDistrict, findStep, isDone, lessonNumber } from '../trail.ts'

export function nextOfTopic(state: Saved, topic: Topic): { lesson?: string; district?: District } {
  const lesson = topic.lessons.find((id) => !isDone(state, id))
  if (lesson) return { lesson, district: findStep(lesson)?.district }
  return { district: districts.find(({ id }) => id === topic.later?.[0]) }
}
/** Коротко: номер камня на этой улице или другая улица. */
export function topicSoon(state: Saved, topic: Topic): string {
  const { lesson, district } = nextOfTopic(state, topic)
  if (lesson && district === currentDistrict(state))
    return i18n.now.t('Урок {k}', { k: lessonNumber(findStep(lesson)!) })
  return district ? i18n.now.t(district.name) : ''
}
