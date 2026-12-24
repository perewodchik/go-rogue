// Разбор важных мест: найти ход лучше, посмотреть продолжение, сыграть отсюда.
import { type Board, otherColor, type Point } from '@tropa/go'
import type { Mark } from '@tropa/board'
import { i18n } from '@tropa/i18n'
import { open } from '../../nav/index.ts'
import type { SheetContent } from '../../table/index.ts'
import { advise, lostBy } from './advice.ts'
import { explainMove } from './explain-move.ts'
import type { Match } from './match.ts'
import type { Moment } from './moments.ts'

/** Насколько хорош ответ: лучший, тоже хороший или есть место лучше. */
type Grade = 'best' | 'good' | 'worse'

/** again: человек сел играть с этого места. */
export async function review(match: Match, moments: Moment[]): Promise<'again' | 'done'> {
  const { t } = i18n.now
  for (const [i, moment] of moments.entries()) {
    match.talk([t('Важное место {i} из {n}', { i: i + 1, n: moments.length })])
    const board = match.game.at(moment.index)
    const grade = await tryAgain(match, moment, board)
    await showContinuation(match, moment)
    const answer = await match.desk.ask({
      title: grade === 'worse' ? t('Лучше ход 1') : praise(grade),
      body: explainMove(board, moment.best, match.game.me),
      note: t('Цифры показывают возможное продолжение.'),
      go: i < moments.length - 1 ? t('Следующий') : t('К итогу'),
      alt: t('Сыграть отсюда'),
    })
    if (answer !== 'alt') continue
    playFrom(match, moment, board)
    return 'again'
  }
  return 'done'
}

const praise = (grade: Grade): string => {
  const { t } = i18n.now
  if (grade === 'best') return t('Да, сюда')
  return grade === 'good' ? t('Тоже хорошо') : t('Есть место лучше')
}

/** Показывает неудачный ход и просит найти лучше. */
async function tryAgain(match: Match, moment: Moment, board: Board): Promise<Grade> {
  const { game, desk, table } = match
  const { me } = game
  const { t } = i18n.now
  const title = t('Ход {k}', { k: moment.index + 1 })
  table.show(game.at(moment.index), game.log[moment.index - 1]?.p)
  table.marks([{ point: moment.played, kind: 'cross' }])
  desk.say(question(match, moment, title))
  let point: Point
  do point = await table.askMove(me)
  while (board.refusal(me, point))
  table.marks([])
  await table.put(point, me)
  const grade = await gradeOf(match, moment, point, title)
  desk.say({
    title: praise(grade),
    body:
      grade === 'best'
        ? t('Смотрите, как это могло пойти дальше.')
        : t('Вот ещё один путь и его продолжение.'),
  })
  await desk.sleep(grade === 'best' ? 500 : 900)
  return grade
}

function question({ game }: Match, { index }: Moment, title: string): SheetContent {
  const { t } = i18n.now
  const { me, rival, log } = game
  const after = game.at(index + 1)
  const answer = log[index + 1]?.p
  const played = answer ? after.play({ color: rival, point: answer }) : null
  const n = played?.ok ? played.captured.length : 0
  return {
    title,
    body: n
      ? t(
          'Вы сходили в крестик, и соперник сразу снял {n} камень. Найдите ход лучше.|Вы сходили в крестик, и соперник сразу снял {n} камня. Найдите ход лучше.|Вы сходили в крестик, и соперник сразу снял {n} камней. Найдите ход лучше.',
          { n },
        )
      : t('Вы сходили в крестик, и стало хуже. Найдите ход лучше.'),
    act: me === 'B' ? t('Ход чёрных') : t('Ход белых'),
    stone: me,
  }
}

async function gradeOf(match: Match, moment: Moment, point: Point, title: string): Promise<Grade> {
  if (point === moment.best) return 'best'
  if (moment.others.includes(point)) return 'good'
  if (point === moment.played) return 'worse'
  match.desk.say({ title, body: i18n.now.t('Смотрим ваш вариант…') })
  const answer = await advise(match, match.game.rival, 900, match.table.board)
  return lostBy(moment.before, answer) < 0.07 ? 'good' : 'worse'
}

const CONTINUATION = 4
/** Для примера хватает беглого взгляда. */
const GLANCE = 100
/** Лучший ход и что могло быть за ним, с номерами на камнях. */
async function showContinuation(match: Match, { index, best }: Moment): Promise<void> {
  const { game, table, desk } = match
  table.show(game.at(index))
  const marks: Mark[] = []
  let point: Point | null = best
  let color = game.me
  for (let number = 1; point; number++) {
    await table.put(point, color)
    marks.push({ point, kind: 'text', text: String(number) })
    table.marks(marks.filter((mark) => table.at(mark.point)))
    if (number === CONTINUATION) return
    color = otherColor(color)
    point = (await advise(match, color, 600, table.board, GLANCE)).point
    if (point) await desk.sleep(260)
  }
}

function playFrom({ game }: Match, { index }: Moment, board: Board): void {
  const { terms, me, komi } = game
  const { black, white } = board.stones()
  const goal = { t: 'Ход {k} из прошлой партии', v: { k: index + 1 } }
  open({
    kind: 'free',
    terms: {
      rival: terms.rival,
      size: board.size,
      komi,
      district: terms.district.id,
      start: { side: me, turn: me, black, white, goal },
    },
  })
}
