import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf, findStep, lessonNumber, type RouteStep, type Saved, stepStatus } from '../../model/index.ts'
import type { TaggedStop } from './layout/types.ts'
import { NotesRing } from './NotesRing.tsx'
import { spot } from './spot.ts'
import styles from './Stone.module.css'

const STATUS = { done: 'Пройдено', now: 'Следующий шаг', lock: 'Пока закрыто' }

/** Шаг тропы: камень с толщиной и подпись рядом. */
export function StepStone(props: {
  stop: TaggedStop
  state: Saved
  /** Сюда зовёт «Следующий шаг». Пока не пройдена ветка, зовёт она, а не открытый шаг дороги. */
  isNext: boolean
  onOpen(): void
}) {
  const { stop, state, isNext, onOpen } = props
  const { t } = useI18n()
  const { id, kind, boss, title, small, notes, tag, r } = stop
  const status = stepStatus(state, id)
  const step = findStep(id)!
  /** Шаг открыт, но сначала предлагаем ветку перед ним. */
  const isWaiting = status === 'now' && !isNext
  const about = [title, t(isWaiting ? 'Дальше по дороге' : STATUS[status]), notes?.text]
  return (
    <>
      <div
        className={cx(
          styles['node'],
          styles[kind],
          boss && styles['boss'],
          styles[status],
          isWaiting && styles['waiting'],
        )}
        data-step={id}
        data-now={isNext || undefined}
        style={{ ...spot(stop), '--r': `${r}px` } as CSSProperties}
      >
        {isNext && <i className={styles['ring']} />}
        {isNext && <i className={cx(styles['ring'], styles['two'])} />}
        <button
          type="button"
          className={styles['stone']}
          aria-label={about.filter(Boolean).join('. ')}
          onClick={onOpen}
        >
          <Sign step={step} />
          {notes && <NotesRing {...notes} r={r} />}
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
        {notes && <small>{notes.text}</small>}
      </div>
    </>
  )
}
function Sign({ step }: { step: RouteStep }) {
  if (step.kind === 'duel') return <Portrait {...faceOf(step.rival)} className={styles['face']} />
  return step.kind === 'story' ? <Icon name="talk" /> : <b>{lessonNumber(step)}</b>
}
