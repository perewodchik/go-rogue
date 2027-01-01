// Нарисованные камни для обложек и плиток. Размер клетки у каждой картинки свой.
import { type ReactNode, useId } from 'react'

export interface Figure {
  /** Пункты через пробел, столбец и ряд цифрами: «21 32». */
  black: string
  white: string
  /** Пункт, о котором вопрос. */
  asked?: string
}
interface Spot {
  x: number
  y: number
}
export const WOOD = { face: '#e9bd72', light: '#f6d79c', line: '#8a6230', side: '#b98443' }

const spotsOf = (names: string, cell: number): Spot[] =>
  names
    .split(' ')
    .filter(Boolean)
    .map((name) => ({ x: Number(name[0]) * cell, y: Number(name[1]) * cell }))

export function FigureStones({ figure, cell }: { figure: Figure; cell: number }) {
  return (
    <Stones cell={cell} black={spotsOf(figure.black, cell)} white={spotsOf(figure.white, cell)}>
      {spotsOf(figure.asked ?? '', cell).map(({ x, y }) => (
        <circle
          key={`${x} ${y}`}
          {...{ cx: x, cy: y, r: cell * 0.41 }}
          fill="#ffffff66"
          stroke="#b04455"
          strokeWidth={cell * 0.1}
          strokeDasharray={`${cell * 0.2} ${cell * 0.17}`}
        />
      ))}
    </Stones>
  )
}

interface StonesProps {
  cell: number
  black: Spot[]
  white: Spot[]
  children?: ReactNode
}
export function Stones({ cell, black, white, children }: StonesProps) {
  const id = useId()
  return (
    <>
      <defs>
        <radialGradient id={`${id}b`} cx="0.36" cy="0.3" r="0.8">
          <stop stopColor="#454a6c" />
          <stop offset="0.55" stopColor="#23263f" />
          <stop offset="1" stopColor="#171930" />
        </radialGradient>
        <radialGradient id={`${id}w`} cx="0.36" cy="0.3" r="0.85">
          <stop stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f8f2e4" />
          <stop offset="1" stopColor="#d5c9b2" />
        </radialGradient>
      </defs>
      {black.map((spot) => (
        <Stone key={`${spot.x} ${spot.y}`} {...spot} cell={cell} fill={`url(#${id}b)`} glint="#6d7396" />
      ))}
      {white.map((spot) => (
        <Stone key={`${spot.x} ${spot.y}`} {...spot} cell={cell} fill={`url(#${id}w)`} glint="#ffffff" />
      ))}
      {children}
    </>
  )
}

/** Нарисован для клетки в 41 и растянут до нужной. */
const Stone = ({ x, y, cell, fill, glint }: Spot & { cell: number; fill: string; glint: string }) => (
  <g transform={`translate(${x} ${y}) scale(${cell / 41})`}>
    <ellipse cx={3} cy={5} rx={20} ry={19} fill="#00000038" />
    <circle r={19.3} fill={fill} />
    <ellipse cx={-7} cy={-9} rx={6} ry={3.5} fill={glint} transform="rotate(-24 -7 -9)" />
  </g>
)
