import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { Arena } from './core/arena.ts'
import { reloadLedger } from './core/ledger.ts'

/** Турнир живёт, пока открыта вкладка: ушли, и счёт остановился. */
export function useArena(): Arena | null {
  const [arena, setArena] = useState<Arena | null>(null)
  useEffect(() => {
    const closed = new AbortController()
    reloadLedger()
    setArena(new Arena(closed.signal))
    return () => closed.abort()
  }, [])
  return arena
}
export const useArenaState = (arena: Arena) => useStore(arena.state)
