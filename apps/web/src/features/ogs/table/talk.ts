// Переписка на OGS: чьи реплики показывать и о каких стучать.
import type { GameShot } from '../core/OgsGame.ts'
import type { OgsLine } from '../core/types.ts'

type Talk = readonly OgsLine['line'][]
/** Старые реплики приходят вместе с партией: о них не стучим. */
const FRESH = 20

export const myId = ({ me, data }: GameShot): number | null =>
  me && (me === 'B' ? data.players.black : data.players.white).id

/** Говорят только те, кто играет. */
export function saidByPlayers(talk: Talk, shot: GameShot | null): Talk {
  if (!shot) return talk
  const { black, white } = shot.data.players
  return talk.filter(({ player_id: id }) => id === black.id || id === white.id)
}
/** Соперник только что что-то написал. */
export function hasNews(was: Talk, now: Talk, shot: GameShot | null): boolean {
  const last = now.at(-1)
  if (!shot || !last || now.length <= was.length || last.player_id === myId(shot)) return false
  return Date.now() / 1000 - last.date < FRESH
}
