// Чтение лестницы: снимут ли группу, если каждый ход ставит атари.
import type { Board } from './board.ts'
import { coordsOf, pointAt } from './point.ts'
import { type Move, otherColor, type Point } from './types.ts'

/** Длиннее лестницы на доске 19×19 не бывает: она упирается в край. */
const DEPTH = 120

function around(board: Board, point: Point): Point[] {
  const [x, y] = coordsOf(point)
  const sides = [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ] as const
  return sides
    .filter(([a, b]) => a >= 0 && b >= 0 && a < board.size && b < board.size)
    .map(([a, b]) => pointAt(a, b))
}

/** Чем убегает группа в атари: вытянуться или снять атакующий камень, который сам в атари. */
function escapes(board: Board, target: Point): Point[] {
  const own = board.at(target)!
  const found = new Set(board.liberties(target))
  for (const stone of board.group(target))
    for (const next of around(board, stone))
      if (board.at(next) === otherColor(own) && board.liberties(next).length === 1)
        found.add(board.liberties(next)[0]!)
  return [...found]
}

/** Ход атакующего сделан. Отвечает, чем беглец сопротивляется дольше всех. null: он спасся. */
export function runFrom(board: Board, target: Point, depth = DEPTH): Move[] | null {
  const own = board.at(target)
  if (!own) return []
  if (board.liberties(target).length > 1 || depth <= 0) return null
  const foe = otherColor(own)
  // Не убежал: последнее дыхание занимают, и группа снята.
  let longest: Move[] = [
    { color: own, point: null },
    { color: foe, point: board.liberties(target)[0]! },
  ]
  for (const point of escapes(board, target)) {
    const next = board.copy()
    if (!next.play({ color: own, point }).ok) continue
    const answer = catchFrom(next, target, depth - 2)
    if (!answer) return null
    if (answer.length + 1 > longest.length || longest[0]!.point === null)
      longest = [{ color: own, point }, ...answer]
  }
  return longest
}

/** Ход за атакующим: вся лестница до снятия камней. null: так не поймать. */
export function catchFrom(board: Board, target: Point, depth = DEPTH): Move[] | null {
  const own = board.at(target)
  if (!own) return []
  const free = board.liberties(target)
  if (free.length > 2) return null
  const foe = otherColor(own)
  for (const point of free) {
    const next = board.copy()
    if (!next.play({ color: foe, point }).ok) continue
    const rest = runFrom(next, target, depth - 1)
    if (rest) return [{ color: foe, point }, ...rest]
  }
  return null
}
