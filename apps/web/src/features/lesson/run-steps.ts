import { dropMistake } from '../../model/index.ts'
import { choose, clearDead } from './questions.ts'
import { nameScore } from './name-score.tsx'
import { show } from './show.tsx'
import { solve } from './solve.tsx'
import type { Step, StepContext, StepResult, Teaching } from './teaching.ts'

/** Сколько вопросов задали и на сколько ответили с первого раза. */
export interface Outcome {
  asked: number
  clean: number
}

function runStep(step: Step, context: StepContext): Promise<StepResult> {
  if (step.kind === 'show') return show(step, context)
  if (step.kind === 'solve') return solve(step, context)
  if (step.kind === 'count') return nameScore(step, context)
  return step.kind === 'choice' ? choose(step, context) : clearDead(step, context)
}

/** Шаги идут только вперёд. */
export async function runSteps(steps: Step[], teaching: Teaching): Promise<Outcome> {
  const { desk, lesson, lessonNumber, mix, before = { asked: 0, clean: 0 }, repeat } = teaching
  const outcome = { asked: 0, clean: 0 }
  const count = repeat?.count ?? steps.length + before.asked
  // Засчитано то, что решили без ошибки. Ошибка ничего не отнимает, но полоса на ней стоит.
  const earlier = repeat ? count - steps.length : before.clean
  for (const [i, step] of steps.entries()) {
    desk.table.lay(step.position)
    const result = await runStep(step, {
      ...teaching,
      steps: {
        // Ошибку повторяют на её прежнем месте: ряд от повтора не растёт.
        at: repeat ? repeat.places[i]! : i + before.asked,
        count,
        // В уроке полоса идёт по шагам, а на экзамене не подсказывает, верен ли ответ.
        ...(!lesson && !mix?.exam && { done: earlier + outcome.clean }),
        ...(lessonNumber !== undefined && { number: lessonNumber }),
      },
      last: i === steps.length - 1,
      tries: { misses: 0 },
    })
    if (result === 'shown') continue
    outcome.asked++
    if (result === 'miss') continue
    outcome.clean++
    if (!lesson && step.ref) dropMistake(step.ref)
  }
  return outcome
}
