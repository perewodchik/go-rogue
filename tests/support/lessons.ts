// Шаги уроков: по ним сценарий знает, куда ставить камни.
import { crop } from '../../packages/board/src/view/crop.ts'
import * as content from '../../packages/content/src/index.ts'
import { type Target, target } from './app.ts'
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
/** Верхний левый пункт видимой части доски. */
export interface View {
  x0: number
  y0: number
}
export interface Lesson {
  id: string
  steps: LessonStep[]
  views: View[]
}
const GOLDEN = readGolden<Lesson[]>('lesson-steps')

/** Урок, каким он стоит на столе: в прототипе куски доски из образца, в приложении целая доска. */
export function lessonOf(id: string, which: Target = target): Lesson {
  if (which === 'old') return GOLDEN.find((lesson) => lesson.id === id)!
  const steps = content.lessonSteps(content.lessons.find((lesson) => lesson.id === id)!)
  return { id, steps: steps.map(asOld), views: steps.map(viewOf) }
}

/** Шаг в том виде, в каком его понимает помощник сценариев. */
export function asOld(step: content.LessonStep): LessonStep {
  const { size, black, white, moves } = step.position
  const d = { n: size, b: black, w: white, v: step.kind === 'solve' ? step.line : moves }
  if (step.kind === 'solve') return { kind: 'solve', d: { ...d, who: step.answers } }
  if (step.kind === 'choice') return { kind: 'choice', d, opts: step.options, right: step.right }
  if (step.kind === 'dead') return { kind: 'dead', d, dead: step.dead }
  return { kind: 'show', d }
}
const viewOf = ({ position }: content.LessonStep): View => (position.part ? crop(position) : { x0: 0, y0: 0 })
