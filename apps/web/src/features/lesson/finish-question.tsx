import type { SheetContent } from '../../table/index.ts'
import { NamedTopic } from './NamedTopic.tsx'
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

/** Верный ответ: записываем его и ждём «Дальше». В смеси теперь можно назвать тему. */
export async function finishQuestion(
  step: Step,
  context: StepContext,
  sheet: SheetContent,
): Promise<Answered> {
  const { desk, mix, mentor, steps, last, tries } = context
  const result = tries.misses ? 'miss' : 'clean'
  tellAnswer(step, context, true)
  context.solved(result)
  mix?.onAnswer(result === 'clean')
  const topic = mix && topicOf(step)
  const answer = await desk.ask({
    mentor: { who: mentor },
    steps,
    tone: 'ok',
    ...sheet,
    foot: topic ? (choose) => <NamedTopic topic={topic} onRead={() => choose('page')} /> : sheet.foot,
    go: nextText(last),
    onward: !last,
  })
  if (answer === 'page') leaveFor(desk, manualPage(topic!))
  return result
}
