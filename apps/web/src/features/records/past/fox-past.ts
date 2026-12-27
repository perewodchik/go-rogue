import type { FoxPastGame, FoxPlayer } from '@tropa/protocol'
import { foxRank, foxSum } from '../../../model/index.ts'
import { request } from '../../../platform/index.ts'
import type { PastGame, PastSource } from './past-game.ts'

const toPlayer = ({ name, grade }: FoxPlayer) => {
  const rank = foxRank(grade)
  return { name, ...(rank !== undefined && { rank }) }
}
const toGame = ({ id, n, komi, players: { B, W }, count, result, at }: FoxPastGame): PastGame => ({
  id,
  n,
  komi,
  players: { B: toPlayer(B), W: toPlayer(W) },
  result: foxSum(result, { B: B.name, W: W.name }),
  winner: result.winner,
  at,
  count,
})

/**
 * Браузеру сайт Fox не отвечает, поэтому спрашивает наш сервер.
 * after: «номер аккаунта:номер последней партии».
 */
export const foxPast: PastSource = {
  async page(name, after) {
    const [uid, last] = after ? after.split(':') : []
    const past = await request('GET /api/fox/games', undefined, { query: { name, uid, after: last } })
    return {
      name: past.name || name,
      games: past.games.map(toGame),
      more: past.more && `${past.uid}:${past.more}`,
    }
  },
  first: (id) => `${id}:0`,
  record: async (id) => (await request('GET /api/fox/record', undefined, { query: { id } })).sgf,
}
