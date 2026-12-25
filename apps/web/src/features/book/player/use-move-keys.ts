import { useEffect, useRef } from 'react'
import { getPlace } from '../../../nav/index.ts'
import type { MovePlayer } from './MovePlayer.ts'

const STEP: Record<string, 1 | -1> = { ArrowLeft: -1, ArrowRight: 1 }
const FIELDS = 'input, textarea, select, header'

/** Стрелки ← → листают ходы. onEnd: ходы кончились, а стрелку нажали ещё раз. */
export function useMoveKeys(pick: (by: 1 | -1) => MovePlayer | null, onEnd?: (by: 1 | -1) => void): void {
  const now = useRef({ pick, onEnd })
  useEffect(() => {
    now.current = { pick, onEnd }
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      const by = STEP[event.key]
      if (!by || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (getPlace().activity || (event.target as Element).closest?.(FIELDS)) return
      const { pick, onEnd } = now.current
      const player = pick(by)
      if (!player && !onEnd) return
      event.preventDefault()
      if (player?.canStep(by)) void (by > 0 ? player.forward() : player.back())
      else if (!event.repeat) onEnd?.(by)
    }
    addEventListener('keydown', listen)
    return () => removeEventListener('keydown', listen)
  }, [])
}
