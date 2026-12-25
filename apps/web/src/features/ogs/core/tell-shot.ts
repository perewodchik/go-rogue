import { otherColor } from '@tropa/go'
import type { gameTeller } from '../../../table/index.ts'
import type { GameShot } from './OgsGame.ts'
import { nameOf } from './record.ts'

/** Своя партия на OGS для записи путей. Чужие, которые смотрят, не записываем. */
export function tellShot(tell: ReturnType<typeof gameTeller>, { data, me, moves, phase }: GameShot): void {
  if (!me) return
  const { width: size, handicap = 0 } = data
  const who = nameOf(data, otherColor(me))
  const isOver = phase === 'finished'
  tell({ kind: 'ogs', who, size, me, komi: Number(data.komi), handicap, moves, isOver })
}
