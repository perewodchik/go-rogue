import type { Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { knock } from '../../model/index.ts'
import { finishQuestion } from './finish-question.tsx'
import { type Step, type StepContext, tellAnswer } from './teaching.ts'

/** Вопрос с вариантами. */
export async function choose(
  step: Step & { kind: 'choice' },
  context: StepContext,
): Promise<'clean' | 'miss'> {
  const { desk, mentor, steps } = context
  const { t } = i18n.now
  const title = t(step.question)
  const why = t(step.explanation)
  for (const move of step.before) {
    await desk.sleep(420)
    await desk.table.put(move.slice(1), move[0] as Color)
  }
  const options = step.options.map((option) => t(option))
  const ask = (note?: string) =>
    desk.ask({ mentor: { who: mentor }, title, note, tone: 'bad', options, steps })
  let misses = 0
  const right = { text: options[step.right]!, give: () => desk.choose(step.right) }
  while ((await desk.expecting(right, ask(misses ? why : undefined))) !== step.right) {
    misses++
    tellAnswer(step, context, false, misses)
    knock(0.2)
  }
  knock(0.6)
  return finishQuestion(step, context, misses, { title, note: t('Верно. {why}', { why }) })
}

/** Уберите мёртвые камни. */
export async function clearDead(
  step: Step & { kind: 'dead' },
  context: StepContext,
): Promise<'clean' | 'miss'> {
  const { desk, mentor, steps } = context
  const { table } = desk
  const { t } = i18n.now
  const left = new Set(step.dead)
  let misses = 0
  while (left.size) {
    desk.say({
      mentor: { who: mentor },
      title: t(step.question),
      note: misses ? t(step.explanation) : '',
      tone: 'bad',
      act: t('Остался {n} камень|Осталось {n} камня|Осталось {n} камней', { n: left.size }),
      steps,
    })
    const wanted = [...left][0]!
    const right = { text: wanted, give: () => table.choose(wanted) }
    const point = await desk.expecting(right, table.askMove(null))
    if (!table.at(point)) continue
    if (!left.has(point)) {
      misses++
      tellAnswer(step, context, false, misses)
      knock(0.2)
      table.marks([{ point, kind: 'cross' }])
      continue
    }
    const group = table.board.group(point)
    for (const stone of group) left.delete(stone)
    table.marks([])
    await table.lift(group)
  }
  const words = { title: t('Доска чистая'), note: t('Верно. Теперь можно считать.') }
  return finishQuestion(step, context, misses, words)
}
