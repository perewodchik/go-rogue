import { findStones } from '@tropa/board'
import type { CSSProperties } from 'react'

/** Камни у имён того же цвета, что на доске: зелёным нефритом играют не «чёрные». */
export function stonePaint(id: string): CSSProperties {
  const { B, W } = findStones(id)
  if (!B || !W) return {}
  const shine = (from: string, to: string) => `radial-gradient(circle at 36% 32%, ${from}, ${to} 75%)`
  return {
    '--stone-black': shine(`color-mix(in srgb, ${B.base}, white 38%)`, B.base),
    '--stone-white': shine('white', `color-mix(in srgb, ${W.base}, black 8%)`),
  } as CSSProperties
}
