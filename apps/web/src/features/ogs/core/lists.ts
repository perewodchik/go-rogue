// Какие партии идут: свои и чужие.
import { api } from './api.ts'
import { ask } from './link.ts'
import { useOgs } from './session.ts'
import type { LiveGame, OgsClock } from './types.ts'

export interface MyGame {
  id: number
  n: number
  foe: string
  isMyTurn: boolean
}
interface ActiveGame {
  id: number
  width: number
  height: number
  black?: { username: string }
  white?: { username: string }
  json?: { clock?: OgsClock }
  clock?: OgsClock
}
export async function myGames(): Promise<MyGame[]> {
  const { active_games: games = [] } = await api<{ active_games?: ActiveGame[] }>('ui/overview')
  const { user } = useOgs.getState()
  return games
    .filter(({ width, height }) => width === height && width <= 19)
    .map(({ id, width, black, white, json, clock }) => ({
      id,
      n: width,
      foe: (black?.username === user?.name ? white?.username : black?.username) ?? '',
      isMyTurn: (json ? json.clock : clock)?.current_player === user?.id,
    }))
}
/** Живые партии сильных игроков, без командных и закрытых. */
export async function liveGames(): Promise<LiveGame[]> {
  const { results } = await ask<{ results: LiveGame[] }>('gamelist/query', {
    list: 'live',
    sort_by: 'rank',
    where: { hide_beginning: true, hide_end: true, rengo: false },
    from: 0,
    limit: 30,
  })
  return results.filter(
    (game) => game.width === game.height && game.width <= 19 && !game.rengo && !game.private,
  )
}
