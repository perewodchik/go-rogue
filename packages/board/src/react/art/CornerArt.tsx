import { type Figure, FigureStones, WOOD } from './Stones.tsx'

const CELL = 41
/** Ширина с запасом: коврик бывает во весь экран телефона. */
const WIDE = 900

/** Угол доски лежит наискось и уходит за край того, на чём нарисован: он доску обрезает. */
export const CornerArt = ({ figure }: { figure: Figure }) => (
  <svg viewBox="0 0 240 190" aria-hidden="true">
    <g transform="translate(34 46) rotate(-9)">
      <rect x={-22} y={-14} width={WIDE} height={400} rx={9} fill="#00000030" />
      <rect x={-26} y={-26} width={WIDE} height={400} rx={9} fill={WOOD.face} />
      <path d={`M-26 -17a9 9 0 019-9h${WIDE}v6h-${WIDE}a9 9 0 00-9 9z`} fill={WOOD.light} />
      <path
        d={Array.from({ length: 24 }, (_, i) => `M${i * CELL} 0v340M0 ${i * CELL}h${WIDE}`).join('')}
        stroke={WOOD.line}
        strokeWidth={1.8}
      />
      <FigureStones figure={figure} cell={CELL} />
    </g>
  </svg>
)
