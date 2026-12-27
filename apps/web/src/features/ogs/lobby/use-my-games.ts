import { useCallback, useEffect, useState } from 'react'
import { isOnline, onOnline } from '../core/link.ts'
import { type MyGame, myGames } from '../core/lists.ts'

/** Свои начатые партии на OGS. */
export function useMyGames(): MyGame[] {
  const [games, setGames] = useState<MyGame[]>([])
  const load = useCallback(() => void myGames().then(setGames, () => {}), [])
  useEffect(() => {
    if (isOnline()) load()
    return onOnline(load)
  }, [load])
  return games
}
