import { Portrait, SignPortrait } from '@tropa/ui'
import { faceOf } from '../../model/index.ts'
import { ANCHORS, isAnchor, type PlayerId } from './core/players.ts'

/** Лицо соперника с тропы или короткий знак бота OGS. */
export function PlayerFace({ who, className }: { who: PlayerId; className?: string | undefined }) {
  const look = className === undefined ? {} : { className }
  return isAnchor(who) ? (
    <SignPortrait sign={ANCHORS[who].sign} {...look} />
  ) : (
    <Portrait {...faceOf(who)} {...look} />
  )
}
