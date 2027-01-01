// Из чего состоит занятие курса «Конец партии». Доску поворачивают и меняют цвета,
// поэтому в why нет ни сторон, ни цветов. Числа в словах берутся из расчёта, а не отсюда.
import type { LineLesson } from '../corners/line.ts'

export interface Task {
  position: string
  /** Мысль, которую позиция показывает. Нет: хватает посчитанного. */
  why?: string
}
/** Позиция в разборе. steps: слова к доске и к каждому ходу, сколько слов, столько и ходов покажем. */
export interface Idea extends Task {
  title: string
  steps: string[]
  /** Показать место, где первым пошёл этот цвет. Нет: лучшая игра. */
  first?: 'B' | 'W'
}
export interface EndgameLesson {
  /** Он же в адресе и в прогрессе: не менять. */
  id: string
  /** Мысль занятия. */
  lead: string
  ideas: Idea[]
  tasks: Task[]
  sources: LineLesson['sources']
}
