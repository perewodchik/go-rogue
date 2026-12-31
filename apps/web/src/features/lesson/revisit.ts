// Шаг, который уже решили: сюда вернулись кнопкой «Назад».
import { i18n } from '@tropa/i18n'
import type { SheetContent } from '../../table/index.ts'
import { countFoot } from './count-foot.tsx'
import { scoredWords, showLand } from './name-score.tsx'
import { clearedWords } from './questions.ts'
import { wordsOf } from './solve.tsx'
import { standAfter } from './stand-after.ts'
import type { Step, StepContext } from './teaching.ts'
import { nextText } from './texts.ts'

type Question = Exclude<Step, { kind: 'show' }>

/** Показывает решение. again: человек хочет решить ещё раз. */
export async function revisit(step: Question, { desk, mentor, steps, last }: StepContext) {
  standSolved(step, desk)
  const answer = await desk.ask({
    mentor: { who: mentor },
    steps,
    tone: 'ok',
    ...wordsAfter(step),
    foot: countFoot(step, desk),
    alt: i18n.now.t('Решить ещё раз'),
    go: nextText(last),
    onward: !last,
  })
  return answer === 'alt' ? 'again' : 'next'
}

function standSolved(step: Question, desk: StepContext['desk']): void {
  const { table } = desk
  const { position } = step
  if (step.kind === 'solve') {
    standAfter(desk, position, step.line)
    const point = step.line.findLast((move) => move[0] === step.answers)!.slice(1)
    if (table.at(point)) table.marks([{ point, kind: 'good' }])
  } else if (step.kind === 'choice') {
    if (step.before.length) standAfter(desk, position, step.before)
  } else if (step.kind === 'count') {
    showLand(step, table)
  } else {
    const board = table.board.copy()
    board.remove(step.dead)
    table.show(board)
  }
}

function wordsAfter(step: Question): SheetContent {
  const { t } = i18n.now
  if (step.kind === 'dead') return clearedWords()
  if (step.kind === 'count') return scoredWords(step)
  if (step.kind === 'choice')
    return { title: t(step.question), note: t('Верно. {why}', { why: t(step.explanation) }) }
  return { ...wordsOf(step), note: t('Этот шаг вы уже решили.') }
}
