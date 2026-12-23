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
  const { stones, lines } = drawing(position)
  return (
    <svg
      className={[styles['mini'], className].filter(Boolean).join(' ')}
      width={size}
      height={size}
      viewBox="0 0 100 100"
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
  const cell = 100 / (count + 0.4)
  const text = (value: number) => value.toFixed(1)
  const at = (i: number) => (i + 0.7) * cell
  const last = view.size - 1
  const left = view.x0 ? 0 : at(0)
  const right = view.x1 < last ? 100 : at(count - 1)
  const top = view.y0 ? 0 : at(0)
  const bottom = view.y1 < last ? 100 : at(view.y1 - view.y0)
  const lines = Array.from(
    { length: count },
    (_, i) =>
      `M${text(at(i))} ${text(top)}V${text(bottom)}M${text(left)} ${text(at(i))}H${text(right)}`,
  ).join('')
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
    stones: [...position.black.map(stone('black')), ...position.white.map(stone('white'))],
  }
}
