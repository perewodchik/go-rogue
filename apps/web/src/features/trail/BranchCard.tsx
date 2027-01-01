// Карточка остановки на ветке.
import { useI18n } from '@tropa/i18n'
import type { Saved } from '../../model/index.ts'
import { describe } from './branch-about.tsx'
import type { Frame } from './layout/frame.ts'
import type { PlacedBranch } from './layout/types.ts'
import { StepCard } from './StepCard.tsx'

export function BranchCard(props: {
  placed: PlacedBranch
  index: number
  r: number
  state: Saved
  frame: Frame
}) {
  const { placed, index, r, state, frame } = props
  const i18n = useI18n()
  const { branch } = placed
  const stop = branch.stops[index]!
  const { action, body } = describe(stop, { state, branch, i18n })
  return (
    <StepCard at={{ ...placed.stops[index]!, r }} frame={frame} action={action}>
      {body}
    </StepCard>
  )
}
