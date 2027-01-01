import type { Move } from '@tropa/go'
import type { Choice, SheetContent } from '../../table/index.ts'
import { NamedTopic } from './NamedTopic.tsx'
import { PlayOn } from './play-on.ts'
import { PlayOnBar } from './MovesBar.tsx'
import { type Answered, type Step, type StepContext, tellAnswer, topicOf } from './teaching.ts'
import { nextText } from './texts.ts'

/**
 * Верный ответ: записываем его и ждём «Дальше». В смеси теперь можно назвать тему.
 * played: ходы решения. Есть: доску можно крутить дальше, пока не нажали «Дальше».
 */
export async function finishQuestion(
  step: Step,
  context: StepContext,
  sheet: SheetContent,
  played?: readonly Move[],
): Promise<Answered> {
  const { desk, mix, mentor, steps, tries } = context
  const result = tries.misses ? 'miss' : 'clean'
  tellAnswer(step, context, true)
  context.solved(result)
  mix?.onAnswer(result === 'clean')
  const last = context.last && !mix?.returns?.()
  const topic = mix && topicOf(step)
  const game = played?.length ? new PlayOn(desk, step.position, played) : null
  const foot = (choose: (choice: Choice) => void) => (
    <>
      {topic ? <NamedTopic topic={topic} /> : sheet.foot?.(choose)}
      {game && <PlayOnBar game={game} />}
    </>
  )
  await desk.ask({
    mentor: { who: mentor },
    steps: steps.solved === undefined ? steps : { ...steps, solved: [...steps.solved, steps.at] },
    tone: 'ok',
    ...sheet,
    foot,
    turn: game?.turnBy,
    go: nextText(last),
    onward: !last,
  })
  await game?.stop()
  return result
}
