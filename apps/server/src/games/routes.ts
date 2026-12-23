import type { Endpoint } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import { userKey } from '../accounts/player.ts'
import { need } from '../fault.ts'
import type { Request } from '../http/request.ts'
import type { Routes } from '../http/router.ts'
import type { Services } from '../services.ts'
import type { GameState } from './state.ts'

type GameEndpoint = Extract<Endpoint, `${string} /api/games${string}` | `${string} /api/history`>

const KB = 1024
const MAX_STREAMS = 60

/** Сколько потоков открыто с одного адреса. */
function streamCounter() {
  const open = new Map<string, number>()
  return ({ ip, res }: Pick<Request, 'ip' | 'res'>) => {
    const count = open.get(ip) ?? 0
    need(count < MAX_STREAMS, 'slow', 429)
    open.set(ip, count + 1)
    res.on('close', () => {
      const left = (open.get(ip) ?? 1) - 1
      if (left > 0) open.set(ip, left)
      else open.delete(ip)
    })
  }
}

export function gameRoutes({ rooms, games, history, limit }: Services): Routes<GameEndpoint> {
  const countStream = streamCounter()
  const answer = (state: GameState, keys: PlayerKey[]) => {
    const game = rooms.view(state, keys)
    return { game, you: game.you }
  }
  return {
    'GET /api/games': ({ visitor }) => ({ items: rooms.openOf(visitor.keys) }),
    'POST /api/games': async ({ visitor, body, ip }) => {
      const terms = await body(4 * KB)
      limit(`make:${ip}`, 40, 600)
      const game = games.create(visitor.asPlayer(terms, limit), terms)
      return answer(game, visitor.keys)
    },
    'GET /api/games/:id': ({ visitor, id }) => {
      const game = rooms.load(id)
      if (game) return answer(game, visitor.keys)
      const found = history.record(id, visitor.owner)
      need(found, 'none', 404)
      const { owner, ...record } = found
      return { game: null, you: null, record: { ...record, mine: visitor.keys.includes(owner) } }
    },
    'POST /api/games/:id/join': async ({ visitor, id, body, ip }) => {
      const introduction = await body(4 * KB)
      limit(`join:${ip}`, 60, 600)
      const game = rooms.find(id)
      const seat = () => visitor.asPlayer(introduction, limit)
      games.join(game, () => visitor.keys, seat)
      return answer(game, visitor.keys)
    },
    'POST /api/games/:id/do': async ({ visitor, id, body, ip }) => {
      const action = await body(4 * KB)
      limit(`do:${visitor.owner ?? ip}`, 240, 60)
      const game = rooms.find(id)
      games.act(game, visitor.keys, action)
      return { game: rooms.view(game, visitor.keys) }
    },
    'GET /api/games/:id/events': (call) => {
      const { visitor, id, ip, req, res } = call
      const game = rooms.find(id)
      countStream(call)
      req.socket.setTimeout(0)
      rooms.watch(game, visitor.keys, visitor.owner ?? ip, res)
      return null
    },
    'GET /api/history': ({ visitor, query }) => {
      const { owner } = visitor
      if (!owner) return { items: [], more: false, kinds: {} }
      const filter = { kind: query.get('kind'), before: Number(query.get('before')) }
      return { ...history.page(owner, filter), kinds: history.countKinds(owner) }
    },
    'POST /api/history': async ({ visitor, body }) => {
      const user = visitor.member()
      const note = await body(256 * KB)
      limit(`note:${user.id}`, 120, 3600)
      return { id: history.add(userKey(user.id), note) }
    },
  }
}
