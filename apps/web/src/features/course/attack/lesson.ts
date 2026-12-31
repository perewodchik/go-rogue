// Из чего состоит занятие курса «Атака и защита». Доску поворачивают, поэтому в словах нет сторон и пунктов.
import type { LineLesson } from '../corners/line.ts'

/** Позиция, где ученик выбирает. why: почему верный ответ верен. */
export interface Place {
  position: string
  why: string
}
/** Позиция в разборе. steps: слова к доске и к каждому ходу линии, сколько слов, столько и ходов покажем. */
export interface Idea extends Place {
  title: string
  steps: string[]
}
export interface AttackLesson {
  /** Он же в адресе и в прогрессе: не менять. */
  id: string
  /** Мысль занятия. */
  lead: string
  ideas: Idea[]
  places: Place[]
  sources: LineLesson['sources']
}
