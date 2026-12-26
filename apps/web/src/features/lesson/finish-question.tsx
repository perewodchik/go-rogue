import type { Move } from '@tropa/go'
import type { Choice, SheetContent } from '../../table/index.ts'
import { NamedTopic } from './NamedTopic.tsx'
import { PlayOn } from './play-on.ts'
import { PlayOnBar } from './PlayOnBar.tsx'
import { SourceNote } from './SourceNote.tsx'
import {
  type Answered,
  leaveFor,
  manualPage,
  type Step,
  type StepContext,
  tellAnswer,
  topicOf,
} from './teaching.ts'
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
  const { desk, mix, mentor, steps, last, tries } = context
  const result = tries.misses ? 'miss' : 'clean'
  tellAnswer(step, context, true)
  context.solved(result)
  mix?.onAnswer(result === 'clean')
  const topic = mix && topicOf(step)
  const game = played?.length ? new PlayOn(desk, step.position, played) : null
  const sources = step.kind === 'solve' && step.source ? [step.source] : (context.lesson?.sources ?? [])
  const foot = (choose: (choice: Choice) => void) => (
    <>
      {topic ? <NamedTopic topic={topic} onRead={() => choose('page')} /> : sheet.foot?.(choose)}
      {game && <PlayOnBar game={game} />}
      {sources.length > 0 && <SourceNote sources={sources} />}
    </>
  )
  const answer = await desk.ask({
    mentor: { who: mentor },
    steps,
    tone: 'ok',
    ...sheet,
    foot,
    go: nextText(last),
    onward: !last,
  })
  await game?.stop()
  if (answer === 'page') leaveFor(desk, manualPage(topic!))
  return result
}
