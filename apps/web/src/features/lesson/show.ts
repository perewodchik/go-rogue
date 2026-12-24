import type { Diagram } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { marksOf, type SheetContent } from '../../table/index.ts'
import type { Step, StepContext } from './teaching.ts'
import { nextText, withDot } from './texts.ts'

/** Столько ходов человек ставит сам. Длиннее: показываем. */
const BY_HAND = 3

const colorOf = (move: string) => move[0] as Color
const pointOf = (move: string): Point => move.slice(1)

/** Объяснение: диаграмма и слова учителя. */
export async function show(step: Step & { kind: 'show' }, context: StepContext): Promise<'shown'> {
  const { desk, lesson, steps, mentor } = context
  const { t } = i18n.now
  const { position } = step
  const text = withDot(t(position.text))
  const opening = lesson && steps.at === 0
  const sheet: SheetContent = {
    mentor: { who: mentor, warning: step.trap && t('Осторожно') },
    title: lesson && t(lesson.title),
    body: opening ? t(lesson.idea) : text,
    note: opening ? text : '',
    steps,
  }
  const long = position.moves.length > BY_HAND
  for (;;) {
    if (long) await playAll(position, sheet, context)
    else await playByHand(position, sheet, context)
    const alt = long ? t('Показать ещё раз') : undefined
    const answer = await desk.ask({ ...sheet, go: nextText(context.last), alt })
    if (answer !== 'alt') return 'shown'
    desk.table.lay(position)
  }
}

async function playByHand(position: Diagram, sheet: SheetContent, { desk }: StepContext): Promise<void> {
  const { t } = i18n.now
  const { table } = desk
  for (const move of position.moves) {
    const [color, point] = [colorOf(move), pointOf(move)]
    if (color !== colorOf(position.moves[0]!)) {
      await desk.sleep(420)
      await table.put(point, color)
      continue
    }
    table.marks([...marksOf(position), { point, kind: 'ring' }])
    const act =
      color === 'B'
        ? t('Поставьте чёрный камень на отмеченный пункт')
        : t('Поставьте белый камень на отмеченный пункт')
    desk.say({ ...sheet, act, stone: color })
    const right = { text: point, give: () => table.choose(point) }
    while ((await desk.expecting(right, table.askMove(color))) !== point) desk.nope()
    table.marks(marksOf(position))
    await table.put(point, color)
  }
}

async function playAll(position: Diagram, sheet: SheetContent, { desk }: StepContext): Promise<void> {
  const { table } = desk
  desk.say(sheet)
  await desk.sleep(600)
  for (const [i, move] of position.moves.entries()) {
    await table.put(pointOf(move), colorOf(move))
    const numbers = position.moves
      .slice(0, i + 1)
      .map((played, k) => ({ point: pointOf(played), kind: 'text', text: String(k + 1) }) as const)
      .filter(({ point }) => table.at(point))
    table.marks([...marksOf(position), ...numbers])
    await desk.sleep(430)
  }
}
