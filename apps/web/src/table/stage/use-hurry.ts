import { useEffect } from 'react'
import { knock } from '../../model/index.ts'
import type { StageSide } from './types.ts'

const LAST = 5
/** Последние секунды своего хода слышно, даже если смотришь на доску. */
export function useHurry(me: StageSide | null, isOn: boolean): void {
  const left = me?.isActive ? Math.ceil(me.clock?.seconds ?? 0) : 0
  useEffect(() => {
    if (isOn && left > 0 && left <= LAST) knock(0.35)
  }, [isOn, left])
}
