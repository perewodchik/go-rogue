import { countingOf, settled } from '@tropa/content'
import { CountPanel, type Desk, type SheetContent } from '../../table/index.ts'
import type { Step } from './teaching.ts'

/** Счёт под словами учителя, если шаг о счёте. isAsking: итог пока не говорим. */
export function countFoot(step: Step, desk: Desk, isAsking = false): SheetContent['foot'] {
  const { kind, position } = step
  // Мёртвые камни считают пленниками.
  const known = position.count && (kind === 'count' ? settled(step).known : position.count)
  if (!known) return undefined
  // Свой у каждого шага: выбранный способ счёта с прошлого не остаётся.
  const key = `${position.text}${known.komi}`
  return () => (
    <CountPanel
      key={key}
      table={desk.table}
      known={known}
      isAsking={isAsking}
      first={kind === 'count' ? countingOf(step) : undefined}
    />
  )
}
