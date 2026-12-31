// Из чего состоит занятие курса «Приёмы». Цвет и угол меняются, поэтому в словах нет ни того ни другого.
import type { LineLesson } from '../corners/line.ts'

/** Позиция, где ученик ищет ход. why: что он сделал, когда нашёл. */
export interface Task {
  position: string
  why: string
}
/** Приём в разборе. steps: слова к доске до первого хода и к каждому ходу. */
export interface Trick extends Task {
  title: string
  steps: string[]
}
export interface TesujiLesson {
  /** Он же в адресе и в прогрессе: не менять. */
  id: string
  lead: string
  tricks: Trick[]
  tasks: Task[]
  sources: LineLesson['sources']
}
