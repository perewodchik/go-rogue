import { type Figure, FigureStones, WOOD } from './Stones.tsx'

const CELL = 20

/** Фигура на поле 5×5, середина в «22». Линии как выжженные: под ними виден тот же материал, на котором они лежат. */
export const FigureArt = ({ figure }: { figure: Figure }) => (
  <svg viewBox="-12 -12 104 104" aria-hidden="true">
    <path
      d={[0, 1, 2, 3, 4].map((i) => `M${i * CELL} 0v${4 * CELL}M0 ${i * CELL}h${4 * CELL}`).join('')}
      stroke={WOOD.line}
      strokeWidth={0.9}
      strokeLinecap="square"
      opacity={0.5}
    />
    <FigureStones figure={figure} cell={CELL} />
  </svg>
)
