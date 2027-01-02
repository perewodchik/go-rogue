import type { WrongLine } from '@tropa/content'
import type { Color, Move } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { SheetContent } from '../../table/index.ts'
import { finishQuestion } from './finish-question.tsx'
import { refute } from './refute.ts'
import { type Answered, type Step, type StepContext, tellAnswer } from './teaching.ts'
import { taskText, turnText, withoutDot } from './texts.ts'

export type SolveStep = Step & { kind: 'solve' }

export function wordsOf({ aim, task, goal, answers }: SolveStep): Pick<SheetContent, 'title' | 'body'> {
  const { t } = i18n.now
  if (aim) return { title: aim }
  if (task) return { title: taskText(task) }
  const body =
    answers === 'B'
      ? t('Тот же приём, другое место. Вы играете чёрными.')
      : t('Тот же приём, другое место. Вы играете белыми.')
  return { title: goal ? withoutDot(t(goal)) : t('Теперь сами'), body }
}

/** Разобранная ошибка с этими ходами. Остаются ходы после неё. */
function wrongLine({ wrong = [] }: SolveStep, played: string[]): WrongLine | undefined {
  const known = wrong.find(({ line }) => played.every((move, i) => line[i] === move))
  return known && { ...known, line: known.line.slice(played.length) }
}

/** Задача: верный ход за ходом, чужие ходы доска делает сама. */
export async function solve(step: SolveStep, context: StepContext): Promise<Answered> {
  const { desk, mentor, lesson, steps, tries } = context
  const { table } = desk
  const { t } = i18n.now
  const { answers: me } = step
  const sheet = wordsOf(step)
  const card = (note?: string, tone?: 'ok' | 'bad') =>
    desk.say({ mentor: { who: mentor }, steps, ...sheet, note, tone, act: turnText(me), stone: me })
  let lines = [step.line, ...step.alternatives]
  const played: Move[] = []
  card()
  for (let at = 0; lines.some((line) => line[at]);) {
    const next = lines.find((line) => line[at])![at]!
    if (next[0] !== me) {
      await desk.sleep(420)
      lines = lines.filter((line) => line[at] === next)
      await table.put(next.slice(1), next[0] as Color)
      played.push({ color: next[0] as Color, point: next.slice(1) })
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
      played.push({ color: me, point })
      at++
      table.marks([{ point, kind: 'good' }])
      if (lines.some((line) => line[at])) card(t('Верно. Продолжайте.'), 'ok')
      continue
    }
    tellAnswer(step, context, false)
    const isHard = tries.misses > 1
    const key = lines[0]![at]!.slice(1)
    const candidates = [...new Set(lines.flatMap((line) => line.slice(at).map((mv) => mv.slice(1))))]
    const known = wrongLine(step, [...played.map(({ color, point: at }) => `${color}${at}`), `${me}${point}`])
    const why = await refute(desk, {
      point,
      color: me,
      key: isHard ? key : null,
      best: key,
      candidates,
      known,
    })
    table.marks(isHard ? [{ point: key, kind: 'ring' }] : [{ point, kind: 'cross' }])
    card(why, 'bad')
  }
  // Решили не сразу: задача всё равно решена, а на повторение уходит молча.
  const note = step.explanation ? t('Верно. {why}', { why: t(step.explanation) }) : t('Верно!')
  const solved = { ...sheet, note }
  // На уроке за решением сразу идёт следующий шаг, крутить доску там незачем.
  return finishQuestion(step, context, solved, lesson ? undefined : played)
}
