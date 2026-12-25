// Карточка остановки на ветке.
import { useI18n } from '@tropa/i18n'
import { nextStop, type Saved } from '../../model/index.ts'
import { describe } from './branch-about.tsx'
import type { Frame } from './layout/frame.ts'
import type { PlacedBranch } from './layout/types.ts'
import { skipAction } from './skip-action.ts'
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
  const next = nextStop(state)
  const skip = next?.kind === 'branch' && next.stop === stop ? skipAction(next, i18n) : null
  return (
    <StepCard at={{ ...placed.stops[index]!, r }} frame={frame} action={action} links={skip ? [skip] : []}>
      {body}
    </StepCard>
  )
}
