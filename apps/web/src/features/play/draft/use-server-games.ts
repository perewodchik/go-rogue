import type { GameBrief } from '@tropa/protocol'
import { useEffect, useState } from 'react'
import { useAccount } from '../../../model/index.ts'
import { request } from '../../../platform/index.ts'

const EVERY = 7000
/** Начатые партии по ссылке. Список обновляется сам, пока страница на виду. */
export function useServerGames(hasServer: boolean): GameBrief[] {
  const login = useAccount((account) => account.user?.login)
  const [games, setGames] = useState<GameBrief[]>([])
  useEffect(() => {
    if (!hasServer) return
    let isGone = false
    const load = () => {
      if (document.hidden) return
      request('GET /api/games').then(
        ({ items }) => !isGone && setGames(items),
        () => {},
      )
    }
    load()
    const timer = setInterval(load, EVERY)
    document.addEventListener('visibilitychange', load)
    return () => {
      isGone = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [hasServer, login])
  return games
}
