import type { Board, Color, Point } from '@tropa/go'
import { inAtari } from './near.ts'

/** В партии до первого захвата важны только атари: снять чужое или спасти своё. */
export function urgentMove(board: Board, color: Color): Point | null {
  let rescue: Point | null = null
  for (const point of board.points()) {
    const owner = board.at(point)
    if (!owner || !inAtari(board, point)) continue
    const exit = board.liberties(point)[0]!
    const after = board.copy()
    if (!after.play({ color, point: exit }).ok) continue
    if (owner !== color) return exit
    if (!inAtari(after, exit)) rescue = exit
  }
  return rescue
}
