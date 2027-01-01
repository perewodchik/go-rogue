import { dropMistake } from '../../model/index.ts'
import { choose, clearDead } from './questions.ts'
import { nameScore } from './name-score.tsx'
import { revisit } from './revisit.ts'
import { show } from './show.tsx'
import { solve } from './solve.tsx'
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
  if (step.kind === 'count') return nameScore(step, context)
  return step.kind === 'choice' ? choose(step, context) : clearDead(step, context)
}

/** Шаг, который уже прошли. Прежний ответ остаётся, как бы его ни решили теперь. */
async function runAgain(step: Step, context: StepContext): Promise<void> {
  if (step.kind === 'show') return void (await show(step, context, true))
  if ((await revisit(step, context)) === 'next') return
  context.desk.table.lay(step.position)
  await runStep(step, { ...context, again: true, tries: { misses: 0 }, solved: () => {} })
}

/** Место шага в ряду. Ошибку повторяют на её прежнем месте: остальные шаги уже решены. */
function placeOf(i: number, asked: number, { before = 0, repeat }: Teaching) {
  const at = repeat ? repeat.places[i]! : i + before
  const count = repeat?.count ?? asked + before
  const all = Array.from({ length: count }, (_, k) => k)
  // Ошибки, до которых в повторе ещё не дошли, тоже с галочкой: их уже решили, пусть и не сразу.
  return { at, count, solved: all.filter((k) => (repeat ? k !== at : k < at)) }
}

/** finale: итог после последнего шага. С него тоже возвращаются к шагам. */
export async function runSteps(
  steps: Step[],
  teaching: Teaching,
  finale?: () => Promise<void>,
): Promise<Outcome> {
  const { desk, lesson } = teaching
  const memories = steps.map((): Memory => ({ result: null, tries: { misses: 0 } }))
  let reach = 0
  for (let i = 0; i < steps.length + (finale ? 1 : 0);) {
    const away = new AbortController()
    let next = i + 1
    reach = Math.max(reach, i)
    // Ходят по шагам только в уроке: в смеси и задачах каждый вопрос считается один раз.
    const go = (to: number) => {
      if (to < 0 || to > reach || to === i) return
      next = to
      away.abort()
    }
    if (lesson) desk.state.setState({ walk: { reach, go } })
    const [step, memory] = [steps[i], memories[i]]
    if (!step || !memory) {
      await desk.within(away.signal, finale!)
      i = next
      continue
    }
    desk.table.lay(step.position)
    const { at, count, solved } = placeOf(i, steps.length, teaching)
    const context: StepContext = {
      ...teaching,
      steps: {
        at,
        count,
        // На уроке по делениям ходят, а на экзамене не подсказываем: отметки только у задач.
        ...(!lesson && !teaching.mix?.exam && { solved }),
        ...(teaching.lessonNumber !== undefined && { number: teaching.lessonNumber }),
      },
      last: i === steps.length - 1,
      tries: memory.tries,
      again: false,
      solved: (result) => (memory.result = result),
    }
    const isNew = !memory.result
    await desk.within(away.signal, async () => {
      if (isNew) memory.result = await runStep(step, context)
      else await runAgain(step, context)
    })
    if (isNew && !lesson && memory.result === 'clean' && step.ref) dropMistake(step.ref)
    i = next
  }
  desk.state.setState({ walk: undefined })
  const asked = memories.filter(({ result }) => result !== 'shown')
  return { asked: asked.length, clean: asked.filter(({ result }) => result === 'clean').length }
}
