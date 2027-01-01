// Подсчёт: мёртвые камни отмечаем вместе. Соперник может один раз не согласиться и предложить доиграть.
import { type Point, score, type Score } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { knock } from '../../model/index.ts'
import { countedLand, type SheetContent } from '../../table/index.ts'
import type { Match } from './match.ts'
import { MatchTally } from './MatchTally.tsx'

/** Счёт или null, если решили доиграть. */
export async function countTogether(match: Match): Promise<Score | null> {
  const { game, desk, table } = match
  const { board, turn, komi, terms } = game
  const { t } = i18n.now
  match.talk()
  desk.say({ title: t('Считаем вместе'), body: t('Ищу камни, которым не спастись.') })
  await match.sleep(60)
  const found = (await (await match.engine).settle(board, turn, 500, match.signal)).dead
  match.signal.throwIfAborted()
  let dead = new Set(found)
  for (;;) {
    const result = score(board, dead, komi, terms.counting)
    const disagrees = !match.hasArgued && !isSame(dead, found)
    showCount(match, dead, result)
    const answer = await desk.askOrPoint(sheetOf(match, result, dead.size, disagrees), match.signal)
    if (typeof answer === 'object') {
      if (table.at(answer.point)) dead = toggled(dead, board.group(answer.point), answer.point)
    } else if (answer === 'alt' && disagrees) {
      dead = new Set(found)
    } else if (answer === 'go' && !disagrees) {
      await clear(match, dead)
      return result
    } else {
      match.hasArgued ||= disagrees
      match.showBoard()
      return null
    }
  }
}

const isSame = (dead: Set<Point>, found: Point[]): boolean =>
  dead.size === found.length && found.every((point) => dead.has(point))

function toggled(dead: Set<Point>, group: Point[], point: Point): Set<Point> {
  const next = new Set(dead)
  for (const stone of group)
    if (dead.has(point)) next.delete(stone)
    else next.add(stone)
  knock(0.4)
  return next
}

function showCount({ table }: Match, dead: Set<Point>, { territory }: Score): void {
  const empty = (points: Point[]) => points.filter((point) => !dead.has(point))
  table.marks([...dead].map((point) => ({ point, kind: 'cross' })))
  table.territory({ B: empty(territory.B), W: empty(territory.W) })
}

async function clear({ table, game }: Match, dead: Set<Point>): Promise<void> {
  table.marks([])
  if (dead.size) await table.lift([...dead])
  table.territory(countedLand(table.board, game.terms.counting ?? 'area'))
}

function sheetOf(match: Match, result: Score, dead: number, disagrees: boolean): SheetContent {
  const { t } = i18n.now
  const table = { foot: () => <MatchTally match={match} score={result} />, hasFoe: true }
  if (disagrees)
    return {
      title: t('Доиграем и проверим?'),
      body: t('{foe} видит это иначе. Сыграйте с этого места, и станет ясно.', { foe: match.foeName }),
      ...table,
      go: t('Играть дальше'),
      alt: t('Вернуть отметки'),
    }
  return {
    title: t('Считаем вместе'),
    body: dead
      ? t('Крестиком отмечены мёртвые камни, сейчас их снимут. Не согласны? Нажмите на группу.')
      : t('Мёртвых камней нет. Если это не так, нажмите на группу.'),
    ...table,
    go: t('Всё верно'),
    alt: t('Играть дальше'),
  }
}
