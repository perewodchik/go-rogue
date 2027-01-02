// Стол ученика: слева разминка и её кнопка, справа доска между чашами.
// Стол цвета темы, свой цвет только у вещей на нём.
import { BowlArt } from '@tropa/board'
import type { ReactNode } from 'react'
import styles from './StudyTable.module.css'

/** children: слова и кнопка. */
export const StudyTable = ({ board, children }: { board: ReactNode; children: ReactNode }) => (
  <section className={styles['table']}>
    <Stitches />
    {children}
    <div className={styles['seat']}>
      <BowlArt color="W" />
      {board}
      <BowlArt color="B" />
    </div>
  </section>
)

/** Стёжка сашико на ткани: лист конопли, шаг 48. */
const Stitches = () => (
  <svg className={styles['stitches']} aria-hidden="true">
    <pattern id="sashiko" width="48" height="83.14" patternUnits="userSpaceOnUse">
      <path d={LEAF} />
    </pattern>
    <rect width="100%" height="100%" fill="url(#sashiko)" />
  </svg>
)

const LEAF = hempLeaf(48)

/** Узор из треугольников: в каждом из середины идут стежки к трём углам. */
function hempLeaf(side: number): string {
  const high = (side * Math.sqrt(3)) / 2
  const text = (...at: number[]) => at.map((one) => one.toFixed(2)).join(' ')
  const triangle = (x: number, y: number, up: boolean) => {
    const base = up ? y + high : y
    const top = up ? y : y + high
    const corners = [
      [x, base],
      [x + side, base],
      [x + side / 2, top],
    ] as const
    const middle = text(x + side / 2, base + (top - base) / 3)
    const [a, b, c] = corners.map((corner) => text(...corner))
    return `M${a}L${b}L${c}ZM${a}L${middle}L${b}M${middle}L${c}`
  }
  return [0, 1]
    .flatMap((row) =>
      [-1, -0.5, 0, 0.5, 1].map((at) =>
        // Во втором ряду треугольники сдвинуты на полшага.
        triangle(at * side, row * high, Number.isInteger(at) === (row === 1)),
      ),
    )
    .join('')
}
