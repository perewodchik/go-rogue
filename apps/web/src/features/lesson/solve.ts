import type { Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { SheetContent } from '../../table/index.ts'
import { finishQuestion } from './finish-question.tsx'
import { refute } from './refute.ts'
import { type Step, type StepContext, tellAnswer } from './teaching.ts'
import { taskText, turnText, withoutDot } from './texts.ts'

type SolveStep = Step & { kind: 'solve' }

function words({ aim, task, goal, answers }: SolveStep): Pick<SheetContent, 'title' | 'body'> {
  const { t } = i18n.now
  if (aim) return { title: aim, body: t('Тему назовём после ответа.') }
  if (task) return { title: taskText(task) }
  const body =
    answers === 'B'
      ? t('Тот же приём, другое место. Вы играете чёрными.')
      : t('Тот же приём, другое место. Вы играете белыми.')
  return { title: goal ? withoutDot(t(goal)) : t('Теперь сами'), body }
}

/** Задача: верный ход за ходом, чужие ходы доска делает сама. */
export async function solve(step: SolveStep, context: StepContext): Promise<'clean' | 'miss'> {
  const { desk, mentor, steps } = context
  const { table } = desk
  const { t } = i18n.now
  const { answers: me } = step
  const sheet = words(step)
  const card = (note?: string, tone?: 'ok' | 'bad') =>
    desk.say({ mentor: { who: mentor }, steps, ...sheet, note, tone, act: turnText(me), stone: me })
  let misses = 0
  let lines = [step.line, ...step.alternatives]
  card()
  for (let at = 0; lines.some((line) => line[at]);) {
    const next = lines.find((line) => line[at])![at]!
    if (next[0] !== me) {
      await desk.sleep(420)
      lines = lines.filter((line) => line[at] === next)
      await table.put(next.slice(1), next[0] as Color)
      at++
      continue
    }
    const wanted = next.slice(1)
    const point = await desk.expecting({ text: wanted, give: () => table.choose(wanted) }, table.askMove(me))
    if (table.at(point)) {
      desk.nope()
      continue
    }
    const right = lines.filter((line) => line[at]?.slice(1) === point)
    if (right.length) {
      lines = right
      await table.put(point, me)
      at++
      table.marks([{ point, kind: 'good' }])
      if (lines.some((line) => line[at])) card(t('Верно. Продолжайте.'), 'ok')
      continue
    }
    misses++
    tellAnswer(step, context, false, misses)
    const key = lines[0]![at]!.slice(1)
    const why = await refute(desk, { point, color: me, key: misses > 1 ? key : null })
    table.marks(misses > 1 ? [{ point: key, kind: 'ring' }] : [{ point, kind: 'cross' }])
    card(why, 'bad')
  }
  const note = misses ? t('Верно. Эта задача ждёт на вкладке «Задачи».') : t('Верно!')
  return finishQuestion(step, context, misses, { ...sheet, ...(step.aim && { body: '' }), note })
}
