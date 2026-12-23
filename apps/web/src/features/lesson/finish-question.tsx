import { i18n } from '@tropa/i18n'
import type { SheetContent } from '../../table/index.ts'
import { NamedTopic } from './NamedTopic.tsx'
import { leaveFor, manualPage, type Step, type StepContext, tellAnswer, topicOf } from './teaching.ts'
import { nextText } from './texts.ts'

/** Верный ответ: записываем его и ждём «Дальше». В смеси теперь можно назвать тему. */
export async function finishQuestion(
  step: Step,
  context: StepContext,
  misses: number,
  sheet: SheetContent,
): Promise<'clean' | 'miss'> {
  const { desk, mix, mentor, steps, last } = context
  tellAnswer(step, context, true, misses)
  mix?.onAnswer(!misses)
  const topic = mix && topicOf(step)
  const answer = await desk.ask({
    mentor: { who: mentor },
    steps,
    tone: 'ok',
    ...sheet,
    foot: topic && ((choose) => <NamedTopic topic={topic} onRead={() => choose('page')} />),
    go: nextText(last),
  })
  if (answer === 'page') leaveFor(desk, manualPage(topic!))
  return misses ? 'miss' : 'clean'
}
export const pageLabel = (): string => i18n.now.t('Страница учебника')
