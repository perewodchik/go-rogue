// История OGS открыта всем: страница спрашивает их сайт сама и без входа.
import { i18n } from '@tropa/i18n'
import type { Words } from '@tropa/protocol'
import { wonBy } from '../../../model/index.ts'
import { OGS } from '../../../platform/index.ts'
import type { PastGame, PastSource } from './past-game.ts'

const PAGE = 50

interface Player {
  id: number
  username: string
  ranking?: number
  icon?: string
}
type Pair = Record<'black' | 'white', Player>
export interface OgsPastGame {
  id: number
  width: number
  height: number
  komi: string | number | null
  players: Pair
  /** Какой была сила, когда играли. */
  historical_ratings?: Partial<Pair>
  outcome: string
  black_lost: boolean
  white_lost: boolean
  /** null: ещё играют. */
  ended: string | null
}

async function ask(path: string): Promise<Response> {
  const response = await fetch(`${OGS}/api/v1/${path}`).catch(() => null)
  if (!response) throw new Error(i18n.now.t('OGS не отвечает. Попробуйте ещё раз чуть позже.'))
  if (!response.ok) throw new Error(i18n.now.t('OGS ответил {k}', { k: response.status }))
  return response
}
export const askJson = async <T>(path: string): Promise<T> => (await ask(path)).json() as Promise<T>

function resultOf({ outcome, black_lost, white_lost, players }: OgsPastGame): Words {
  if (/cancel/i.test(outcome)) return { t: 'Партию отменили' }
  if (black_lost === white_lost) return { t: /^0(\.0)? point/i.test(outcome) ? 'Ничья' : 'Партия окончена' }
  const isBlack = white_lost
  const points = /([\d.]+)\s*point/i.exec(outcome)
  if (points) return wonBy(isBlack, Number(points[1]))
  if (/resign/i.test(outcome))
    return { t: '{foe} сдаётся', v: { foe: (isBlack ? players.white : players.black).username } }
  if (/time/i.test(outcome))
    return { t: isBlack ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }
  return { t: isBlack ? 'Чёрные выиграли' : 'Белые выиграли' }
}

export function readOgsGame(game: OgsPastGame): PastGame[] {
  const { id, width, height, komi, players, historical_ratings: then, ended } = game
  // На других досках листать у нас нельзя.
  if (width !== height || width < 2 || width > 19) return []
  const player = (side: keyof Pair) => {
    const { icon } = players[side]
    const rank = then?.[side]?.ranking ?? players[side].ranking
    return { name: players[side].username, ...(rank !== undefined && { rank }), ...(icon && { icon }) }
  }
  return [
    {
      id: String(id),
      n: width,
      komi: komi === null ? null : Number(komi),
      players: { B: player('black'), W: player('white') },
      result: resultOf(game),
      winner: game.black_lost === game.white_lost ? null : game.white_lost ? 'B' : 'W',
      at: Date.parse(ended ?? ''),
      count: null,
      url: `${OGS}/game/${id}`,
    },
  ]
}

async function findPlayer(name: string): Promise<Player> {
  const { results } = await askJson<{ results: Player[] }>(`players/?username=${encodeURIComponent(name)}`)
  const player = results.find(({ username }) => username.toLowerCase() === name.toLowerCase())
  if (!player) throw new Error(i18n.now.t('Такого ника на OGS нет'))
  return player
}

/** after: «номер игрока:страница». */
export const ogsPast: PastSource = {
  async page(name, after) {
    const [id, page] = after ? after.split(':') : []
    const player = id ? { id, username: name } : await findPlayer(name)
    const { results, next } = await askJson<{ results: OgsPastGame[]; next: string | null }>(
      `players/${player.id}/games/?page_size=${PAGE}&page=${page ?? 1}&ended__isnull=false&ordering=-ended`,
    )
    return {
      name: player.username,
      games: results.flatMap(readOgsGame),
      more: next ? `${player.id}:${Number(page ?? 1) + 1}` : null,
    }
  },
  first: (id) => `${id}:1`,
  record: async (id) => (await ask(`games/${id}/sgf`)).text(),
}
