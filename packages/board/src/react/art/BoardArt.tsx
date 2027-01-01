import { coordsOf, type Point } from '@tropa/go'
import { Stones, WOOD } from './Stones.tsx'

const SIDE = 100

/** Вся доска прямо сверху, с толщиной снизу. Для маленьких досок: на 19×19 камни были бы точками. */
export function BoardArt({ size, black, white }: { size: number; black: Point[]; white: Point[] }) {
  const cell = SIDE / size
  const at = (point: Point) => {
    const [x, y] = coordsOf(point)
    return { x: (x + 0.5) * cell, y: (y + 0.5) * cell }
  }
  const [first, last] = [cell / 2, SIDE - cell / 2]
  const lines = Array.from({ length: size }, (_, i) => first + i * cell)
  return (
    <svg viewBox="-4 -4 108 114" aria-hidden="true">
      <rect x={-3} y={2} width={106} height={107} rx={5} fill={WOOD.side} />
      <rect x={-3} y={-3} width={106} height={106} rx={5} fill={WOOD.face} />
      <path d="M-3 2a5 5 0 015-5h96a5 5 0 015 5v1a5 5 0 00-5-4h-96a5 5 0 00-5 4z" fill={WOOD.light} />
      <path
        d={lines.map((at) => `M${at} ${first}V${last}M${first} ${at}H${last}`).join('')}
        stroke={WOOD.line}
        strokeWidth={0.7}
        strokeLinecap="square"
      />
      <Stones cell={cell} black={black.map(at)} white={white.map(at)} />
    </svg>
  )
}
