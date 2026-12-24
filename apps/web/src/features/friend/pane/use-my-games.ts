import type { GameBrief } from '@tropa/protocol'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAccount } from '../../../model/index.ts'
import { request } from '../../../platform/index.ts'

const EVERY = 7000
/** Начатые партии. Список обновляется сам, пока вкладка на виду. */
export function useMyGames() {
  const login = useAccount((account) => account.user?.login)
  const [games, setGames] = useState<GameBrief[]>([])
  const isGone = useRef(false)
  const load = useCallback(() => {
    if (document.hidden) return
    request('GET /api/games').then(
      ({ items }) => {
        if (!isGone.current) setGames(items)
      },
      () => {},
    )
  }, [])
  useEffect(() => {
    isGone.current = false
    load()
    const timer = setInterval(load, EVERY)
    return () => {
      isGone.current = true
      clearInterval(timer)
    }
  }, [load, login])
  return { games, load }
}
