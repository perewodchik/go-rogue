// Диаграммы показа: камни, ходы по руке или подряд, подпись источника.
import type { Diagram } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { Mark } from '@tropa/board'
import { knock } from '../../model/index.ts'
import { type Desk, marksOf, type SheetContent } from '../../table/index.ts'
import { countFoot } from './count-foot.tsx'
import { MovesBar } from './MovesBar.tsx'
import { standAfter } from './stand-after.ts'
import type { Step, StepContext } from './teaching.ts'
import { nextText, withDot } from './texts.ts'
import styles from './lesson.module.css'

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
  const foot = countFoot(step, desk)
  return {
    mentor: { who: mentor },
    warning: step.trap && t('Осторожно'),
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
  const count = position.moves.length
  const canTurn = long || (isSeen && !!count)
  /** Лист, когда на доске at ходов. */
  const talk = (at: number, isBusy = false): SheetContent => ({
    ...sheet,
    go: nextText(last),
    onward: !last,
    isBusy,
    ...(canTurn && {
      foot: (choose) => (
        <>
          {sheet.foot?.(choose)}
          <MovesBar at={at} count={count} isBusy={isBusy} onGo={(to) => choose(`move:${to}`)}>
            {at < count || isBusy ? (
              <span>{i18n.now.t('Ход {k} из {n}', { k: at, n: count })}</span>
            ) : (
              <button type="button" className={styles['again']} onClick={() => choose('alt')}>
                {i18n.now.t('Показать ещё раз')}
              </button>
            )}
          </MovesBar>
        </>
      ),
      turn: (by) => desk.choose(`move:${at + by}`),
    }),
  })
  if (isSeen) standPlayed(position, count, long, context)
  else if (long) await playAll(position, talk(0, true), context)
  else await playByHand(position, sheet, context)
  for (let at = count; ;) {
    const answer = await desk.ask(talk(at))
    if (answer === 'alt') {
      desk.table.lay(position)
      await playAll(position, talk(0, true), context)
      at = count
      continue
    }
    const to = typeof answer === 'string' && answer.startsWith('move:') ? Number(answer.slice(5)) : null
    if (to === null) return 'shown'
    if (to < 0 || to > count) continue
    if (to > at) knock()
    at = to
    standPlayed(position, at, true, context)
  }
}

/** Диаграмма, на которой сделаны первые count ходов. */
function standPlayed(position: Diagram, count: number, isNumbered: boolean, { desk }: StepContext): void {
  desk.table.lay(position)
  if (!count) return
  standAfter(desk, position, position.moves.slice(0, count))
  desk.table.marks(isNumbered ? numbered(desk, position, count) : marksOf(position))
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
  const { t } = i18n.now
  const { table } = desk
  // Кнопки стоят на местах с самого начала: лист от показа не меняется.
  desk.say(sheet)
  await desk.sleep(600)
  for (const [i, move] of position.moves.entries()) {
    const [color, point] = [colorOf(move), pointOf(move)]
    await table.put(point, color)
    table.marks(numbered(desk, position, i + 1))
    if (point === '--') desk.say({ ...sheet, note: color === 'B' ? t('Чёрные пасуют.') : t('Белые пасуют.') })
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
