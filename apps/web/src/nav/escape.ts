import { useEffect, useRef } from 'react'

const waiting: (() => void)[] = []

/** Escape закрывает то, что открыли последним. */
export function useEscape(onEscape: (() => void) | null): void {
  const latest = useRef(onEscape)
  useEffect(() => {
    latest.current = onEscape
  })
  const active = !!onEscape
  useEffect(() => {
    if (!active) return
    const handler = () => latest.current?.()
    waiting.push(handler)
    return () => void waiting.splice(waiting.indexOf(handler), 1)
  }, [active])
}
export const escape = (): void => waiting.at(-1)?.()
