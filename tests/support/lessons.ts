// Шаги уроков: по ним сценарий знает, куда ставить камни.
import { crop } from '../../packages/board/src/view/crop.ts'
import * as content from '../../packages/content/src/index.ts'

export interface Diagram {
  n?: number
  b: string[]
  w: string[]
  v: string[]
  who?: 'B' | 'W' | 0
}
export interface LessonStep {
  kind: 'show' | 'solve' | 'choice' | 'dead' | 'count'
  d: Diagram
  alt?: string[][]
  opts?: string[]
  right?: number
  play?: string[]
  dead?: string[]
  /** Очки тех, о ком спросили, без коми. */
  score?: { B?: number; W?: number }
  /** Вместо очков спросили разницу. */
  isLead?: boolean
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

/** Урок, каким он стоит на столе. */
export function lessonOf(id: string): Lesson {
  const steps = content.lessonSteps(content.lessons.find((lesson) => lesson.id === id)!)
  return { id, steps: steps.map(asShown), views: steps.map(viewOf) }
}

/** Шаг в том виде, в каком его понимает помощник сценариев. */
export function asShown(step: content.LessonStep): LessonStep {
  const { size, black, white, moves } = step.position
  const d = { n: size, b: black, w: white, v: step.kind === 'solve' ? step.line : moves }
  if (step.kind === 'solve') return { kind: 'solve', d: { ...d, who: step.answers } }
  if (step.kind === 'choice') return { kind: 'choice', d, opts: step.options, right: step.right }
  if (step.kind === 'count') {
    return { kind: 'count', d, score: content.askedPoints(step), isLead: !!step.lead }
  }
  if (step.kind === 'dead') return { kind: 'dead', d, dead: step.dead }
  return { kind: 'show', d }
}
const viewOf = ({ position }: content.LessonStep): View =>
  position.part || position.window ? crop(position) : { x0: 0, y0: 0 }
