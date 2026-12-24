import { StoneDot } from '@tropa/ui'
import type { Decision } from '../../../table/index.ts'
import { Soft } from '../parts.tsx'
import { CandidateList } from './CandidateList.tsx'
import { nameOf, percent, reasonOf } from './names.ts'
import styles from './table.module.css'

interface DecisionsProps {
  decisions: readonly Decision[]
  size: number
  chosen: Decision | null
  onChoose(decision: Decision | null): void
}
/** Все решения движка, последние сверху. Раскрыто выбранное, а пока не выбрали, последнее. */
export function Decisions({ decisions, size, chosen, onChoose }: DecisionsProps) {
  const last = decisions.at(-1)
  if (!last) return <Soft>Соперник ещё не ходил.</Soft>
  const shown = chosen && decisions.includes(chosen) ? chosen : last
  return (
    <ol className={styles['decisions']}>
      {decisions.toReversed().map((decision) => {
        const { move, color, point, win, ms, visits, candidates } = decision
        return (
          <li key={`${move} ${decisions.indexOf(decision)}`}>
            <button
              type="button"
              aria-expanded={decision === shown}
              onClick={() => onChoose(decision === chosen ? null : decision)}
            >
              <span>{move}</span>
              <StoneDot color={color} />
              <b>{nameOf(point, size)}</b>
              <span>{percent(win)}</span>
              <small>
                {visits} вар., {(ms / 1000).toFixed(1)} с
              </small>
            </button>
            {decision === shown && (
              <>
                <Soft>{reasonOf(decision)}</Soft>
                <CandidateList candidates={candidates} size={size} taken={point} />
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}
