// Назовите счёт: человек складывает очки одной или обеих сторон и вписывает числа.
import { askedPoints, countedPoints, countingOf, settled, spareOf } from '@tropa/content'
import type { Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { knock } from '../../model/index.ts'
import { countedLand, partSums, type SheetContent, type TableController } from '../../table/index.ts'
import { countFoot } from './count-foot.tsx'
import { finishQuestion } from './finish-question.tsx'
import { ScoreFields, type Typed } from './ScoreFields.tsx'
import { type Answered, type Step, type StepContext, tellAnswer } from './teaching.ts'

type CountStep = Step & { kind: 'count' }

/** О чьей земле речь. Для разницы нужны обе. */
const sidesOf = ({ side }: CountStep): readonly Color[] => (side ? [side] : ['B', 'W'])
/** Поля: разницу вписывают в одно. */
const fieldsOf = (step: CountStep): readonly Color[] => (step.lead ? [step.lead] : sidesOf(step))

export async function nameScore(step: CountStep, context: StepContext): Promise<Answered> {
  const { desk, tries } = context
  const { t } = i18n.now
  const sides = fieldsOf(step)
  const points = { B: 0, W: 0, ...askedPoints(step) }
  const spare = spareOf(step)
  const typed: Typed = { B: '', W: '' }
  const right = {
    text: sides.map((color) => points[color]).join(', '),
    give: () => {
      for (const color of sides) typed[color] = String(points[color])
      desk.choose('go')
    },
  }
  let note = ''
  for (;;) {
    await desk.expecting(right, askScore(step, context, typed, note))
    if (sides.some((color) => !typed[color])) {
      note = sides.length > 1 ? t('Впишите очки обеих сторон.') : t('Впишите число.')
      continue
    }
    const off = sides.map((color) => ({ color, by: Number(typed[color]) - points[color] }))
    if (off.every(({ by }) => Math.abs(by) <= spare)) break
    tellAnswer(step, context, false)
    knock(0.2)
    // Сначала только показываем, где чья земля. Не помогло: пишем и числа.
    const isFirst = tries.misses < 2
    showLand(step, desk.table, !isFirst)
    note = [
      ...off.map(({ color, by }) => (step.lead ? leadText(by) : sideText(color, by, spare))),
      hintText(step, isFirst),
    ].join(' ')
  }
  knock(0.6)
  showLand(step, desk.table)
  return finishQuestion(step, context, { ...scoredWords(step), foot: countFoot(step, desk) })
}

function askScore(step: CountStep, { desk, mentor, steps }: StepContext, typed: Typed, note: string) {
  const { t } = i18n.now
  const { task, position } = step
  const counting = countingOf(step)
  const { prisoners } = position.count ?? {}
  return desk.ask({
    mentor: { who: mentor },
    steps,
    title: task ? t(task) : t('Назовите счёт'),
    // После ошибки задание уже знают, а на телефоне нужно место полям.
    body: note ? '' : aboutText(step),
    note,
    tone: 'bad',
    foot: (choose) => (
      <ScoreFields
        typed={typed}
        sides={fieldsOf(step)}
        isLead={!!step.lead}
        isAgain={!!note}
        counting={counting}
        prisoners={counting === 'territory' ? prisoners : undefined}
        onEnter={() => choose('go')}
      />
    ),
    go: t('Проверить'),
  })
}

/** Что с партией и какая ошибка не страшна. */
function aboutText(step: CountStep): string {
  const { t } = i18n.now
  const n = spareOf(step)
  const spare = n ? t('Ошибка до {n} очков не страшна.', { n }) : ''
  if (step.task) return [step.given && t(step.given), spare].filter(Boolean).join(' ')
  return `${t('Партия окончена, мёртвые камни сняты.')} ${spare}`
}

/** Снимает мёртвые камни и отмечает землю тех, о ком спросили. sums: написать, сколько в каждом куске. */
export function showLand(step: CountStep, table: TableController, sums = true): void {
  const { board } = settled(step)
  const { parts } = step.position
  if (sums) table.show(board)
  const land = countedLand(board, countingOf(step))
  // О чужой земле не спрашивали: её не трогаем.
  const isAsked = (color: Color) => sidesOf(step).includes(color)
  const numbers = parts ? partSums(board, parts) : (land.sums ?? [])
  table.territory({
    B: isAsked('B') ? land.B : [],
    W: isAsked('W') ? land.W : [],
    ...(sums && { sums: numbers.filter(({ color }) => isAsked(color)) }),
  })
}

/** В какую сторону ошиблись. О верной стороне говорим тоже: пересчитывать её не нужно. */
function sideText(color: Color, by: number, spare: number): string {
  const { t } = i18n.now
  const isBlack = color === 'B'
  if (Math.abs(by) <= spare) return isBlack ? t('Чёрные посчитаны верно.') : t('Белые посчитаны верно.')
  if (by < 0) return isBlack ? t('У чёрных очков больше.') : t('У белых очков больше.')
  return isBlack ? t('У чёрных очков меньше.') : t('У белых очков меньше.')
}

function leadText(by: number): string {
  const { t } = i18n.now
  return by < 0 ? t('Разница больше.') : t('Разница меньше.')
}

function hintText(step: CountStep, isFirst: boolean): string {
  const { t } = i18n.now
  if (isFirst) return t('Территория отмечена: проверьте, не забыт ли кусок.')
  if (step.explanation) return t(step.explanation)
  return countingOf(step) === 'territory' && step.position.count
    ? t('В каждом куске стоят его очки. Прибавьте пленников.')
    : t('В каждом куске стоят его очки. Сложите их.')
}

export function scoredWords(step: CountStep): SheetContent {
  const { t } = i18n.now
  const why = step.explanation && t(step.explanation)
  return { title: t('Счёт верный'), note: [resultText(step), why].filter(Boolean).join(' ') }
}

function resultText(step: CountStep): string {
  const { t, num } = i18n.now
  const { B, W } = countedPoints(step)
  if (step.side) return step.side === 'B' ? t('У чёрных {n}.', { n: B }) : t('У белых {n}.', { n: W })
  const komi = step.position.count?.komi
  if (komi === undefined) return t('У чёрных {b}, у белых {w}.', { b: B, w: W })
  const lead = B - W - komi
  const values = { b: B, w: W, komi: num(komi), n: num(Math.abs(lead)) }
  return lead > 0
    ? t('Точно: у чёрных {b}, у белых {w}. С коми {komi} чёрные впереди на {n}.', values)
    : t('Точно: у чёрных {b}, у белых {w}. С коми {komi} белые впереди на {n}.', values)
}
