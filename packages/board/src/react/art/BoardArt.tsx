import { coordsOf, type Point } from '@tropa/go'
import { crop, type Cropped } from '../../view/crop.ts'
import { Stones, WOOD } from './Stones.tsx'

const SIDE = 100

/** Деревянная доска прямо сверху. Большая видна куском: там, где она продолжается, линии идут до обреза. */
export function BoardArt({ position }: { position: Cropped }) {
  const { x0, y0, x1, y1, size } = crop(position)
  const cell = SIDE / (x1 - x0 + 1)
  const middle = (i: number) => (i + 0.5) * cell
  const at = (point: Point) => {
    const [x, y] = coordsOf(point)
    return { x: middle(x - x0), y: middle(y - y0) }
  }
  const isWhole = (from: number, to: number) => [from === 0, to === size - 1] as const
  const ends = ([start, end]: readonly [boolean, boolean]) =>
    [start ? middle(0) : -3, end ? SIDE - middle(0) : SIDE + 3] as const
  const [left, right] = ends(isWhole(x0, x1))
  const [top, bottom] = ends(isWhole(y0, y1))
  const lines = Array.from({ length: x1 - x0 + 1 }, (_, i) => middle(i))
  return (
    <svg viewBox="-3 -3 106 110" aria-hidden="true">
      <rect x={-3} y={2} width={106} height={105} rx={3} fill={WOOD.side} />
      <rect x={-3} y={-3} width={106} height={106} rx={3} fill={WOOD.face} />
      <path
        d={lines.map((at) => `M${at} ${top}V${bottom}M${left} ${at}H${right}`).join('')}
        stroke={WOOD.line}
        strokeWidth={0.55}
      />
      <path d="M0 -3h100a3 3 0 013 3v.8a3 3 0 00-3-3H0a3 3 0 00-3 3V0a3 3 0 013-3z" fill={WOOD.light} />
      <Stones cell={cell} black={position.black.map(at)} white={position.white.map(at)} />
    </svg>
  )
}
