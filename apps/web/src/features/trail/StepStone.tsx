import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf, findStep, lessonNumber, type RouteStep, type Saved, stepStatus } from '../../model/index.ts'
import type { TaggedStop } from './layout/types.ts'
import { spot } from './spot.ts'
import styles from './Stone.module.css'

const STATUS = { done: 'Пройдено', now: 'Следующий шаг', lock: 'Пока закрыто' }

/** Шаг тропы: камень с толщиной и подпись рядом. */
export function StepStone(props: { stop: TaggedStop; state: Saved; onOpen(): void }) {
  const { stop, state, onOpen } = props
  const { t } = useI18n()
  const { id, kind, boss, title, small, tag, r } = stop
  const status = stepStatus(state, id)
  const step = findStep(id)!
  return (
    <>
      <div
        className={cx(styles['node'], styles[kind], boss && styles['boss'], styles[status])}
        data-step={id}
        data-now={status === 'now' || undefined}
        style={{ ...spot(stop), '--r': `${r}px` } as CSSProperties}
      >
        {status === 'now' && <i className={styles['ring']} />}
        {status === 'now' && <i className={cx(styles['ring'], styles['two'])} />}
        <button
          type="button"
          className={styles['stone']}
          aria-label={`${title}. ${t(STATUS[status])}`}
          onClick={onOpen}
        >
          <Sign step={step} />
        </button>
        {kind === 'duel' && status === 'done' && (
          <i className={styles['won']}>
            <Icon name="passed" />
          </i>
        )}
      </div>
      <div
        className={cx(styles['tag'], styles[tag.how], status === 'lock' && styles['far'])}
        style={{ ...spot({ x: Math.round(tag.x), y: Math.round(tag.y) }), width: Math.ceil(tag.w) + 4 }}
      >
        {title}
        {small && <small>{small}</small>}
      </div>
    </>
  )
}
function Sign({ step }: { step: RouteStep }) {
  if (step.kind === 'duel') return <Portrait {...faceOf(step.rival)} className={styles['face']} />
  return step.kind === 'story' ? <Icon name="talk" /> : <b>{lessonNumber(step)}</b>
}
