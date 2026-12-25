import { dropMistake } from '../../model/index.ts'
import { choose, clearDead } from './questions.ts'
import { revisit } from './revisit.ts'
import { show } from './show.ts'
import { solve } from './solve.ts'
import type { Step, StepContext, StepResult, Teaching } from './teaching.ts'

/** Сколько вопросов задали и на сколько ответили с первого раза. */
export interface Outcome {
  asked: number
  clean: number
}
/** Что помним о шаге, пока идёт занятие: к нему могут вернуться. */
interface Memory {
  result: StepResult | null
  tries: { misses: number }
}

function runStep(step: Step, context: StepContext): Promise<StepResult> {
  if (step.kind === 'show') return show(step, context)
  if (step.kind === 'solve') return solve(step, context)
  return step.kind === 'choice' ? choose(step, context) : clearDead(step, context)
}

/** Шаг, который уже прошли. Прежний ответ остаётся, как бы его ни решили теперь. */
async function runAgain(step: Step, context: StepContext): Promise<void> {
  if (step.kind === 'show') return void (await show(step, context, true))
  if ((await revisit(step, context)) === 'next') return
  context.desk.table.lay(step.position)
  await runStep(step, { ...context, again: true, tries: { misses: 0 }, solved: () => {} })
}

export async function runSteps(steps: Step[], teaching: Teaching): Promise<Outcome> {
  const { desk, before = 0, lesson } = teaching
  const memories = steps.map((): Memory => ({ result: null, tries: { misses: 0 } }))
  for (let i = 0; i < steps.length;) {
    const [step, memory] = [steps[i]!, memories[i]!]
    const back = new AbortController()
    // Возвращаются только в уроке: в смеси и задачах каждый вопрос считается один раз.
    if (lesson) desk.state.setState({ back: i ? () => back.abort() : null })
    desk.table.lay(step.position)
    const context: StepContext = {
      ...teaching,
      steps: { at: i + before, count: steps.length + before },
      last: i === steps.length - 1,
      tries: memory.tries,
      again: false,
      solved: (result) => (memory.result = result),
    }
    const isNew = !memory.result
    const passed = await desk.within(back.signal, async () => {
      if (isNew) memory.result = await runStep(step, context)
      else await runAgain(step, context)
      return true
    })
    if (isNew && !lesson && memory.result === 'clean' && step.ref) dropMistake(step.ref)
    i += passed ? 1 : -1
  }
  desk.state.setState({ back: undefined })
  const asked = memories.filter(({ result }) => result !== 'shown')
  return { asked: asked.length, clean: asked.filter(({ result }) => result === 'clean').length }
}
