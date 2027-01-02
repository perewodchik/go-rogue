import { coordsOf, type Point } from '@tropa/go'
import type { Cropped } from '../../view/crop.ts'
import { Stones, WOOD } from './Stones.tsx'

const WIDTH = 360
const HEIGHT = 200
/** Сколько линий помещается вниз: камни крупные, но и большая группа видна. */
const FEWEST = 6
const MOST = 9
/** Камни не дальше стольких линий от главного пункта входят в картинку первыми. */
const NEAR = 4
/** Дерево за крайней линией, в клетках. */
const RIM = 0.9

interface StripProps {
  position: Cropped
  /** Вокруг чего вырезать. */
  focus?: Point | null
  /** Камень с меткой. */
  marked?: Point | null
}

/** Широкая полоса доски сверху: кусок вокруг главного пункта, край доски виден, если он рядом. */
export function StripArt({ position, focus, marked }: StripProps) {
  const { size, black, white } = position
  const stones = [...black, ...white].map(coordsOf)
  const key = focus ? coordsOf(focus) : null
  const near = key
    ? stones.filter(([x, y]) => Math.max(Math.abs(x - key[0]), Math.abs(y - key[1])) <= NEAR)
    : stones
  const span = (axis: 0 | 1) => {
    const values = near.length ? near.map((at) => at[axis]) : [0, size - 1]
    return [Math.min(...values), Math.max(...values)] as const
  }
  const [left, right] = span(0)
  const [top, bottom] = span(1)
  const wide = ((right - left + 2) * HEIGHT) / WIDTH
  const rows = Math.min(MOST, Math.max(FEWEST, bottom - top + 2, Math.ceil(wide)))
  const cell = HEIGHT / rows
  const x0 = startOf((left + right) / 2, WIDTH / cell, size)
  const y0 = startOf((top + bottom) / 2, rows, size)
  const place = ([x, y]: readonly [number, number]) => ({ x: (x - x0) * cell, y: (y - y0) * cell })
  const at = (point: Point) => place(coordsOf(point))
  const [from, to] = [place([0, 0]), place([size - 1, size - 1])]
  const lines = Array.from({ length: size }, (_, i) => place([i, i]))
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width={WIDTH} height={HEIGHT} fill={WOOD.face} />
      <path
        d={lines.map(({ x, y }) => `M${x} ${from.y}V${to.y}M${from.x} ${y}H${to.x}`).join('')}
        stroke={WOOD.line}
        strokeWidth={1.4}
        strokeLinecap="square"
      />
      <Stones cell={cell} black={black.map(at)} white={white.map(at)}>
        {marked && (
          <circle
            {...{ cx: at(marked).x, cy: at(marked).y, r: cell * 0.2 }}
            fill="none"
            stroke="#e2573f"
            strokeWidth={cell * 0.09}
          />
        )}
      </Stones>
    </svg>
  )
}

/** С какого места начать. Обрез проходит между линиями. Доска уже полосы: стоит посередине. */
function startOf(middle: number, length: number, size: number): number {
  const [first, last] = [-RIM, size - 1 + RIM - length]
  if (first >= last) return (first + last) / 2
  return Math.min(Math.max(Math.round(middle - length / 2) - 0.5, first), last)
}
