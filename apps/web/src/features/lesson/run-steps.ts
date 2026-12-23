import { dropMistake } from '../../model/index.ts'
import { choose, clearDead } from './questions.ts'
import { show } from './show.ts'
import { solve } from './solve.ts'
import type { Step, StepContext, StepResult, Teaching } from './teaching.ts'

/** Сколько вопросов задали и на сколько ответили с первого раза. */
export interface Outcome {
  asked: number
  clean: number
}

function runStep(step: Step, context: StepContext): Promise<StepResult> {
  if (step.kind === 'show') return show(step, context)
  if (step.kind === 'solve') return solve(step, context)
  return step.kind === 'choice' ? choose(step, context) : clearDead(step, context)
}

export async function runSteps(steps: Step[], teaching: Teaching): Promise<Outcome> {
  const { desk, before = 0 } = teaching
  const outcome: Outcome = { asked: 0, clean: 0 }
  for (const [i, step] of steps.entries()) {
    desk.table.lay(step.position, step.kind === 'solve' ? step.line : undefined)
    const progress = { at: i + before, count: steps.length + before }
    const result = await runStep(step, { ...teaching, steps: progress, last: i === steps.length - 1 })
    if (result === 'shown') continue
    outcome.asked++
    if (result !== 'clean') continue
    outcome.clean++
    if (step.ref) dropMistake(step.ref)
  }
  return outcome
}
