import type { Point } from '@tropa/go'
import type { Decision } from '../../../table/index.ts'
import { nameOf, percent } from './names.ts'
import styles from './table.module.css'

export type Candidates = Pick<Decision, 'candidates'>

/** Просмотренные ходы: сколько раз смотрел и какой шанс увидел. */
export function CandidateList({ candidates, size, taken, onChoose }: CandidateListProps) {
  const most = Math.max(1, ...candidates.map(({ visits }) => visits))
  return (
    <ul className={styles['candidates']}>
      {candidates.map(({ point, visits, win }) => (
        <li key={point}>
          <button type="button" disabled={!onChoose} onClick={() => onChoose?.(point)}>
            <b>
              {nameOf(point, size)}
              {point === taken && ' ●'}
            </b>
            <span>{percent(win)}</span>
            <i style={{ width: `${(visits / most) * 100}%` }} />
            <small>{visits}</small>
          </button>
        </li>
      ))}
    </ul>
  )
}
interface CandidateListProps extends Candidates {
  size: number
  /** Какой ход выбрал. */
  taken?: Point | null
  onChoose?(point: Point): void
}
