// Диаграммы показа: камни, ходы по руке или подряд, подпись источника.
import type { Diagram } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { Mark } from '@tropa/board'
import { type Desk, marksOf, type SheetContent } from '../../table/index.ts'
import { countFoot } from './count-foot.tsx'
import { SourceNote } from './SourceNote.tsx'
import { standAfter } from './stand-after.ts'
import type { Step, StepContext } from './teaching.ts'
import { nextText, withDot } from './texts.ts'

type ShowStep = Step & { kind: 'show' }

/** Столько ходов человек ставит сам. Длиннее: показываем. */
const BY_HAND = 3

const colorOf = (move: string) => move[0] as Color
const pointOf = (move: string): Point => move.slice(1)

/** Слова учителя к диаграмме. */
function sheetOf(step: ShowStep, { desk, lesson, steps, mentor }: StepContext): SheetContent {
  const { t } = i18n.now
  const { count, text: about } = step.position
  // Числа теперь стоят на доске и в таблице: повторять их словами незачем.
  const text = count ? '' : withDot(t(about))
  const opening = lesson && steps.at === 0
  const tally = countFoot(step, desk)
  const sources = lesson?.sources ?? []
  const foot =
    tally || sources.length
      ? (choose: Parameters<NonNullable<SheetContent['foot']>>[0]) => (
          <>
            {tally?.(choose)}
            {sources.length > 0 && <SourceNote sources={sources} />}
          </>
        )
      : undefined
  return {
    mentor: { who: mentor, warning: step.trap && t('Осторожно') },
    title: lesson && t(lesson.title),
    body: opening ? t(lesson.idea) : text,
    note: opening ? text : '',
    foot,
    steps,
  }
}

/** Объяснение: диаграмма и слова учителя. isSeen: сюда вернулись, ходы уже на доске. */
export async function show(step: ShowStep, context: StepContext, isSeen = false): Promise<'shown'> {
  const { desk, last } = context
  const { position } = step
  const sheet = sheetOf(step, context)
  const long = position.moves.length > BY_HAND
  const canRepeat = long || (isSeen && !!position.moves.length)
  const alt = canRepeat ? i18n.now.t('Показать ещё раз') : undefined
  const talk = { ...sheet, go: nextText(last), onward: !last, alt }
  for (let isPlayed = isSeen; ; isPlayed = false) {
    if (isPlayed) standPlayed(position, long, context)
    else if (long) await playAll(position, talk, context)
    else await playByHand(position, sheet, context)
    const answer = await desk.ask(talk)
    if (answer !== 'alt') return 'shown'
    desk.table.lay(position)
  }
}

/** Диаграмма, на которой ходы уже сделаны. */
function standPlayed(position: Diagram, isNumbered: boolean, { desk }: StepContext): void {
  if (!position.moves.length) return
  standAfter(desk, position, position.moves)
  desk.table.marks(isNumbered ? numbered(desk, position, position.moves.length) : marksOf(position))
}

async function playByHand(position: Diagram, sheet: SheetContent, { desk }: StepContext): Promise<void> {
  const { t } = i18n.now
  const { table } = desk
  for (const move of position.moves) {
    const [color, point] = [colorOf(move), pointOf(move)]
    if (point === '--' || color !== colorOf(position.moves[0]!)) {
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
  // Кнопки стоят на местах с самого начала: лист от показа не меняется.
  desk.say({ ...sheet, isBusy: true })
  await desk.sleep(600)
  for (const [i, move] of position.moves.entries()) {
    await table.put(pointOf(move), colorOf(move))
    table.marks(numbered(desk, position, i + 1))
    await desk.sleep(430)
  }
}

/** Метки диаграммы и номера первых count ходов. Снятым камням номер не нужен. */
function numbered({ table }: Desk, position: Diagram, count: number): Mark[] {
  const numbers = position.moves
    .slice(0, count)
    .map((played, k) => ({ point: pointOf(played), kind: 'text', text: String(k + 1) }) as const)
    .filter(({ point }) => table.at(point))
  return [...marksOf(position), ...numbers]
}
