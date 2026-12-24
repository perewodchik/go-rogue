import { cx } from '@tropa/ui'
import { isDone, markDone, useSaved } from '../../../model/index.ts'
import { type Activity, open } from '../../../nav/index.ts'
import { Act } from '../parts.tsx'
import { apply } from '../redraw.ts'
import styles from './StopRow.module.css'

export interface StopRowProps {
  id: string
  name: string
  note: string
  activity: Activity
  isBranch?: boolean
  /** Встать на этот шаг. */
  onStand?(): void
}
export function StopRow({ id, name, note, activity, isBranch, onStand }: StopRowProps) {
  const isPassed = useSaved((state) => isDone(state, id))
  return (
    <div className={cx(styles['stop'], isBranch && styles['branch'])}>
      <label>
        <input
          type="checkbox"
          aria-label={`${name}: пройден`}
          checked={isPassed}
          onChange={() => apply(() => markDone(id, !isPassed))}
        />
        <span>
          {name}
          <small>
            {id} · {note}
          </small>
        </span>
      </label>
      {onStand && (
        <Act title="Всё до этого шага пройдено, он и дальше нет" onClick={onStand}>
          Сюда
        </Act>
      )}
      <Act onClick={() => open(activity)}>Открыть</Act>
    </div>
  )
}
