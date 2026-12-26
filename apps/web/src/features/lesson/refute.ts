import { type Board, type Color, coordsOf, otherColor, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { knock } from '../../model/index.ts'
import type { Desk } from '../../table/index.ts'

interface WrongMove {
  point: Point
  color: Color
  /** Верный пункт. null: пока не подсказываем. */
  key: Point | null
  /** Пункты из решения: среди них часто лежит и опровержение соперника. */
  candidates?: Point[]
}

const isNearFight = (board: Board, point: Point): boolean => {
  const [px, py] = coordsOf(point)
  const all = [...board.stones().black, ...board.stones().white]
  return all.some((stone) => {
    if (stone === point) return false
    const [sx, sy] = coordsOf(stone)
    return Math.abs(px - sx) + Math.abs(py - sy) <= 2
  })
}

/** Ищет наглядный ответ соперника в гонке дыханий: атари или выигрыш дыхания. */
function findRaceReply(
  board: Board,
  color: Color,
  candidates: Point[],
): { reply: Point; atari: boolean } | null {
  const foe = otherColor(color)
  const own = color === 'B' ? board.stones().black : board.stones().white
  if (own.length < 4) return null
  const foeStones = foe === 'B' ? board.stones().black : board.stones().white
  const shortFoe = foeStones.filter((s) => board.liberties(s).length <= 2)
  for (const reply of candidates) {
    if (board.at(reply)) continue
    const next = board.copy()
    if (!next.play({ color: foe, point: reply }).ok) continue
    if (next.liberties(reply).length < 2) continue
    if (own.some((s) => next.at(s) && next.liberties(s).length === 1)) return { reply, atari: true }
    const squeezesOwn =
      next.liberties(reply).length >= 3 &&
      own.some((s) => next.at(s) && next.group(s).length >= 3 && next.liberties(s).length <= 2)
    const rescuesFoe = shortFoe.some((s) => next.at(s) && next.liberties(s).length >= 4)
    if (squeezesOwn || rescuesFoe) return { reply, atari: false }
  }
  return null
}

/** Показывает, чем плох ход: снимают камень, группу под атари или соперник занимает важный пункт. */
export async function refute(desk: Desk, move: WrongMove): Promise<string> {
  const { point, color } = move
  const { t } = i18n.now
  const { table } = desk
  const before = table.board.copy()
  table.marks([])
  if ((await table.put(point, color)) < 0) {
    table.marks([{ point, kind: 'cross' }])
    knock(0.2)
    return point === table.board.ko
      ? t('Это ко: сразу брать обратно нельзя.')
      : t('Сюда нельзя: у камня не будет дыханий.')
  }
  await desk.sleep(300)
  const text = await answerTo(desk, move)
  await desk.sleep(900)
  table.show(before)
  return text
}

async function answerTo({ table }: Desk, { point, color, key, candidates = [] }: WrongMove): Promise<string> {
  const { t } = i18n.now
  const unsolved = t('Задача пока не решена. Посмотрите ещё раз.')
  const foe = otherColor(color)
  const [liberty, another] = table.board.liberties(point)
  if (liberty && !another) {
    const taken = await table.put(liberty, foe)
    if (taken > 1) return t('Вашим камням не хватило дыханий, их сняли.')
    return taken === 1 ? t('Вашему камню не хватило дыханий, его сняли.') : unsolved
  }
  const ownStones = color === 'B' ? table.board.stones().black : table.board.stones().white
  const seen = new Set<Point>()
  for (const own of ownStones) {
    if (seen.has(own)) continue
    for (const member of table.board.group(own)) seen.add(member)
    const libs = table.board.liberties(own)
    if (libs.length === 1) {
      const taken = await table.put(libs[0]!, foe)
      if (taken > 1) return t('Вашим камням не хватило дыханий, их сняли.')
      if (taken === 1) return t('Вашему камню не хватило дыханий, его сняли.')
    }
  }
  if (!key && isNearFight(table.board, point)) {
    const race = findRaceReply(table.board, color, candidates)
    if (race && (await table.put(race.reply, foe)) >= 0) {
      return race.atari
        ? t('Соперник поставил ваши камни в атари.')
        : t('Соперник ответил и опередил вас по дыханиям.')
    }
  }
  if (!key || table.at(key) || (await table.put(key, foe)) < 0) return unsolved
  return t('Соперник занял важный пункт. Он обведён.')
}
