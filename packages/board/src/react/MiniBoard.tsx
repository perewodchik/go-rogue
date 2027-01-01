import { coordsOf, type Point } from '@tropa/go'
import { crop, type Cropped } from '../view/crop.ts'
import styles from './MiniBoard.module.css'

/** Маленькая доска для карточек: только форма, без дерева. */
export function MiniBoard({
  position,
  size = 96,
  className,
}: {
  position: Cropped
  size?: number
  className?: string
}) {
  const { stones, lines, height, isCorner } = drawing(position)
  return (
    <svg
      className={[styles['mini'], className].filter(Boolean).join(' ')}
      width={size}
      height={size}
      viewBox={`0 0 100 ${height}`}
      // Угол прижат к верхнему левому краю, лишние линии справа и снизу уходят за рамку.
      preserveAspectRatio={isCorner ? 'xMinYMin slice' : 'xMidYMid meet'}
      aria-hidden="true"
    >
      <path d={lines} />
      {stones.map(({ point, ...circle }) => (
        <circle key={point} {...circle} />
      ))}
    </svg>
  )
}

function drawing(position: Cropped) {
  const view = crop(position)
  const count = view.x1 - view.x0 + 1
  // Готовый кусок бывает и вытянутым, остальные квадратные.
  const rows = position.window ? view.y1 - view.y0 + 1 : count
  const cell = 100 / (count + 0.4)
  const height = (rows + 0.4) * cell
  const text = (value: number) => value.toFixed(1)
  const at = (i: number) => (i + 0.7) * cell
  const last = view.size - 1
  const left = view.x0 ? 0 : at(0)
  const right = view.x1 < last ? 100 : at(count - 1)
  const top = view.y0 ? 0 : at(0)
  const bottom = view.y1 < last ? height : at(view.y1 - view.y0)
  const each = (length: number, line: (at: string) => string) =>
    Array.from({ length }, (_, i) => line(text(at(i)))).join('')
  const lines =
    each(count, (x) => `M${x} ${text(top)}V${text(bottom)}`) +
    each(rows, (y) => `M${text(left)} ${y}H${text(right)}`)
  const stone = (look: string) => (point: Point) => {
    const [x, y] = coordsOf(point)
    return {
      point,
      cx: text(at(x - view.x0)),
      cy: text(at(y - view.y0)),
      r: text(cell * 0.46),
      className: styles[look],
    }
  }
  return {
    lines,
    height: Number(text(height)),
    isCorner: !!position.window && !view.x0 && !view.y0 && view.x1 < last && view.y1 < last,
    stones: [...position.black.map(stone('black')), ...position.white.map(stone('white'))],
  }
}
