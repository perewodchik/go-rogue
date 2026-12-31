// Вопросы по теории для экзаменов глав. Задачи экзамена лежат в его шаге на дороге.
import examData from './data/exams.json' with { type: 'json' }

export interface ExamQuestion {
  /** Урок, который об этом рассказал: по нему видно тему и куда вернуться. */
  lesson: string
  question: string
  right: string
  wrong: string[]
  explanation: string
}
/** По районам. */
export const examTheory: Record<string, ExamQuestion[]> = examData
