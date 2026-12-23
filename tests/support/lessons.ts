// Шаги уроков из образца: по ним сценарий знает, куда ставить камни.
import { readGolden } from './golden.ts'

export interface Diagram {
  n?: number
  b: string[]
  w: string[]
  v: string[]
  who?: 'B' | 'W' | 0
}
export interface LessonStep {
  kind: 'show' | 'solve' | 'choice' | 'dead'
  d: Diagram
  alt?: string[][]
  opts?: string[]
  right?: number
  play?: string[]
  dead?: string[]
}
export interface Lesson {
  id: string
  steps: LessonStep[]
}
export const LESSONS = readGolden<Lesson[]>('lesson-steps')
export const lessonOf = (id: string): Lesson => LESSONS.find((lesson) => lesson.id === id)!
