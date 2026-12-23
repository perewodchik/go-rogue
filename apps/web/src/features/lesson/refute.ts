import { type Color, otherColor, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { knock } from '../../model/index.ts'
import type { Desk } from '../../table/index.ts'

interface WrongMove {
  point: Point
  color: Color
  /** Верный пункт. null: пока не подсказываем. */
  key: Point | null
}

/** Показывает, чем плох ход: камень снимают или соперник занимает нужное место. */
export async function refute(desk: Desk, { point, color, key }: WrongMove): Promise<string> {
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
  const text = await answerTo(desk, { point, color, key })
  await desk.sleep(900)
  table.show(before)
  return text
}

async function answerTo({ table }: Desk, { point, color, key }: WrongMove): Promise<string> {
  const { t } = i18n.now
  const unsolved = t('Задача пока не решена. Посмотрите ещё раз.')
  const foe = otherColor(color)
  const [liberty, another] = table.board.liberties(point)
  if (liberty && !another) {
    const taken = await table.put(liberty, foe)
    if (taken > 1) return t('Вашим камням не хватило дыханий, их сняли.')
    return taken === 1 ? t('Вашему камню не хватило дыханий, его сняли.') : unsolved
  }
  if (!key || table.at(key) || (await table.put(key, foe)) < 0) return unsolved
  return t('Соперник занял важный пункт. Он обведён.')
}
