// Что делает ход, одной фразой: для чая и разбора.
import { type Board, type Color, coordsOf, otherColor, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { groupsAmong, inAtari, neighbours, threatens } from './near.ts'

export function explainMove(board: Board, point: Point, color: Color): string {
  const { t } = i18n.now
  const foe = otherColor(color)
  const after = board.copy()
  const played = after.play({ color, point })
  if (!played.ok) return ''
  const near = neighbours(board, point)
  const own = near.filter((at) => board.at(at) === color)
  const alien = near.filter((at) => board.at(at) === foe)
  const taken = played.captured.length
  if (taken)
    return t('Этот ход снимает {n} камень.|Этот ход снимает {n} камня.|Этот ход снимает {n} камней.', {
      n: taken,
    })
  if (own.some((at) => inAtari(board, at)) && !inAtari(after, point))
    return t('Этот ход спасает камни из атари.')
  if (threatens(after, point, foe)) return t('Этот ход ставит чужие камни в атари.')
  const threat = threatOf(board, point, color)
  if (threat) return threat
  if (groupsAmong(board, own) > 1) return t('Этот ход соединяет ваши камни.')
  if (groupsAmong(board, alien) > 1) return t('Этот ход разрезает чужие камни.')
  if (isLonely(board, point)) return t('Здесь больше всего свободного места.')
  return alien.length
    ? t('Этот ход прижимает чужие камни и закрывает границу.')
    : t('Этот ход расширяет ваше место.')
}

/** Что будет, если сюда первым пойдёт соперник. */
function threatOf(board: Board, point: Point, color: Color): string | null {
  const { t } = i18n.now
  const after = board.copy()
  const played = after.play({ color: otherColor(color), point })
  if (!played.ok) return null
  if (played.captured.length) return t('Если сюда пойдёт соперник, он снимет ваши камни.')
  if (threatens(after, point, color)) return t('Если сюда пойдёт соперник, ваши камни попадут в атари.')
  return null
}

/** До ближайшего камня не меньше трёх шагов. */
function isLonely(board: Board, point: Point): boolean {
  const [x, y] = coordsOf(point)
  const { black, white } = board.stones()
  return ![...black, ...white].some((stone) => {
    const [u, v] = coordsOf(stone)
    return Math.abs(u - x) + Math.abs(v - y) < 3
  })
}
