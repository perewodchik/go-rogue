import { manualIndex } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf, findStep, lessonNumber, type RouteStep, type Saved, stepStatus } from '../../model/index.ts'
import { PAGE_AT, PAGE_SIZE } from './layout/lay-road.ts'
import type { TaggedStop } from './layout/types.ts'
import { NotesRing } from './NotesRing.tsx'
import { spot } from './spot.ts'
import styles from './Stone.module.css'

const STATUS = {
  done: 'Пройдено',
  now: 'Следующий шаг',
  skip: 'Пропущено, можно вернуться',
  lock: 'Пока закрыто',
}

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
  const { id, kind, boss, title, small, notes, page, tag, r } = stop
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
        {page && status === 'done' && (
          <Article page={page} isRead={!!state.read[`manual/${page}`]} onOpen={onOpen} />
        )}
      </div>
      <div
        className={cx(styles['tag'], styles[tag.how], status === 'lock' && styles['far'])}
        style={{ ...spot({ x: Math.round(tag.x), y: Math.round(tag.y) }), width: Math.ceil(tag.w) + 4 }}
      >
        {title}
        {small && <small className={cx(kind === 'lesson' && styles['term'])}>{small}</small>}
        {notes && <small>{notes.text}</small>}
      </div>
    </>
  )
}
/** Есть статья про пройденный урок. Открывает карточку шага: справочник в ней, в углу. */
function Article({ page, isRead, onOpen }: { page: string; isRead: boolean; onOpen(): void }) {
  const { t } = useI18n()
  const title = t(manualIndex[page]!.title)
  return (
    <button
      type="button"
      className={cx(styles['article'], isRead && styles['read'])}
      style={{ '--at': PAGE_AT, '--size': `${PAGE_SIZE}px` } as CSSProperties}
      aria-label={t('Справочник: {t}', { t: title })}
      title={title}
      onClick={onOpen}
    >
      <Icon name="page" />
    </button>
  )
}
function Sign({ step }: { step: RouteStep }) {
  if (step.kind === 'duel') return <Portrait {...faceOf(step.rival)} className={styles['face']} />
  if (step.kind === 'lesson') return <b>{lessonNumber(step)}</b>
  return <Icon name={step.kind === 'story' ? 'talk' : 'drill'} />
}
