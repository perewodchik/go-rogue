// Что предложить человеку дальше. Решает только это место: карточка справа, камень на тропе,
// кнопка возврата и конец урока спрашивают здесь.
import { type Branch, type BranchStop, type District, route } from '@tropa/content'
import type { Saved } from './saved/types.ts'
import { branchStatus, currentStep, isDone, type RouteStep } from './trail.ts'

/** Следующий шаг дороги. */
export interface StepAhead {
  kind: 'step'
  district: District
  step: RouteStep
}
/** Остановка на ветке, мимо которой человек только что прошёл. */
export interface BranchAhead {
  kind: 'branch'
  district: District
  branch: Branch
  stop: BranchStop
  /** Куда идти, если ветку пропустить. Нет: дорога уже пройдена. */
  onward?: RouteStep
}
export type NextStop = StepAhead | BranchAhead

/** Отметка «ветку пропустили» лежит среди пройденного: формат прежний, другие устройства её увидят. */
export const skipMark = (at: string): string => `skip-${at}`

/** Нет ничего: пройдена вся тропа и ветки последнего урока. */
export function nextStop(state: Saved): NextStop | undefined {
  const step = currentStep(state)
  const behind = step && hasBegun(state, step) ? undefined : branchBehind(state, step)
  return behind ?? (step && { kind: 'step', district: step.district, step })
}

/** За эту доску уже садились: человек сам ушёл вперёд, назад за веткой не зовём. */
const hasBegun = (state: Saved, { id }: RouteStep): boolean => !!state.open[id] || !!state.beat[id]

/**
 * Ветка последнего пройденного урока или того, что было после него. Партия и сцена урок не отменяют,
 * а к веткам давних уроков не возвращаем: человек их уже прошёл мимо.
 */
function branchBehind(state: Saved, onward: RouteStep | undefined): BranchAhead | undefined {
  const until = onward ? route.indexOf(onward) : route.length
  for (const step of route.slice(0, until).reverse()) {
    const { district } = step
    // В новый район входят с чистого листа: назад за веткой не зовём.
    if (onward && district !== onward.district) return undefined
    const branch = district.branches.find(({ at }) => at === step.id)
    if (branch && !isDone(state, skipMark(branch.at))) {
      const stop = branch.stops.find((one) => branchStatus(state, one, branch.at) === 'open')
      if (stop) return { kind: 'branch', district, branch, stop, ...(onward && { onward }) }
    }
    if (step.kind === 'lesson') return undefined
  }
  return undefined
}
