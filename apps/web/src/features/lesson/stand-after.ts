import type { Diagram, MoveText } from '@tropa/content'
import { toMove } from '@tropa/content'
import { replay } from '@tropa/go'
import type { Desk } from '../../table/index.ts'

/** Доска, где эти ходы уже сделаны: без движения камней. */
export function standAfter({ table }: Desk, position: Diagram, moves: readonly MoveText[]): void {
  const played = moves.map(toMove)
  table.show(replay(position, played), played.at(-1)?.point)
}
