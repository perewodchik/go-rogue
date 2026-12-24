import type { Diagram, ManualPage } from '@tropa/content'

export type LessonItem = {
  /** Рисунок самого шага. */
  own: Diagram | undefined
  /** Что стоит на доске: у шага без рисунка остаётся прежний. */
  diagram: Diagram | undefined
  text: string
} & ({ kind: 'step'; number: number } | { kind: 'mistake' } | { kind: 'practice' })

/** Шаги страницы, частая ошибка и «Попробовать» в конце. */
export function lessonItems({ steps, mistake }: ManualPage): LessonItem[] {
  const items = [
    ...steps.map((step, i) => ({ kind: 'step' as const, number: i + 1, ...step })),
    ...(mistake ? [{ kind: 'mistake' as const, ...mistake }] : []),
    { kind: 'practice' as const, text: '', diagram: undefined },
  ]
  const first = items.find((item) => item.diagram)?.diagram
  return items.map((item, i) => ({
    ...item,
    own: item.diagram,
    diagram: items.slice(0, i + 1).findLast((before) => before.diagram)?.diagram ?? first,
  }))
}
