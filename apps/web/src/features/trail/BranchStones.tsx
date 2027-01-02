import type { Branch, BranchStop } from '@tropa/content'
import { findLesson, manualIndex, positions } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { branchStatus, isDone, type Saved, setTitle } from '../../model/index.ts'
import { originOf } from '../../nav/index.ts'
import type { PlacedBranch } from './layout/types.ts'
import { spot } from './spot.ts'
import roads from './Road.module.css'
import styles from './Stone.module.css'

/** Дощечка ветки и остановки на поляне. */
export function BranchStones(props: {
  placed: PlacedBranch
  state: Saved
  r: number
  /** Остановка, которую предлагает «Следующий шаг». */
  next: BranchStop | null
  onOpen(index: number): void
}) {
  const { placed, state, r, next, onOpen } = props
  const i18n = useI18n()
  const { board, branch } = placed
  const at = { x: Math.round(board.x), y: board.y }
  return (
    <>
      <div
        className={cx(roads['board'], !isDone(state, branch.at) && roads['closed'])}
        style={{ ...spot(at), width: Math.round(board.w) }}
      >
        {board.title}
      </div>
      {branch.stops.map((stop, i) => (
        <div
          key={i}
          className={cx(
            styles['node'],
            styles['branch'],
            styles[kindOf(stop)],
            styles[branchStatus(state, stop, branch.at)],
            stop === next && styles['next'],
          )}
          data-branch={placeOf(stop)}
          data-now={stop === next || undefined}
          style={{ ...spot(placed.stops[i]!), '--r': `${r}px` } as CSSProperties}
        >
          {stop === next && <i className={styles['ring']} />}
          {stop === next && <i className={cx(styles['ring'], styles['two'])} />}
          <button
            type="button"
            className={styles['stone']}
            aria-label={nameOf(stop, branch, i18n) + (stop === next ? `. ${i18n.t('Следующий шаг')}` : '')}
            onClick={() => onOpen(i)}
          >
            <Sign stop={stop} />
          </button>
        </div>
      ))}
    </>
  )
}

const kindOf = (stop: BranchStop) => {
  if ('problems' in stop || 'set' in stop) return 'problems'
  return 'page' in stop || 'lesson' in stop ? 'page' : 'position'
}
/** Как эту остановку помнит nav: сюда вернётся взгляд после занятия. */
function placeOf(stop: BranchStop): string | undefined {
  if ('problems' in stop) return originOf({ kind: 'problems', lesson: stop.problems }) ?? undefined
  if ('set' in stop) return stop.set
  if ('lesson' in stop) return stop.lesson
  return 'position' in stop ? (originOf({ kind: 'position', index: stop.position }) ?? undefined) : undefined
}
function nameOf(stop: BranchStop, branch: Branch, { t }: Translator): string {
  if ('set' in stop) return t('Задачи: {t}', { t: t(setTitle(stop, branch)) })
  if ('problems' in stop) return t('Задачи: {t}', { t: t(findLesson(stop.problems)!.title) })
  if ('lesson' in stop) return t('Урок: {t}', { t: t(findLesson(stop.lesson)!.title) })
  if ('page' in stop) return t('Справочник: {t}', { t: t(manualIndex[stop.page]?.title) })
  return t(positions[stop.position]!.title)
}
function Sign({ stop }: { stop: BranchStop }) {
  if ('problems' in stop || 'set' in stop) return <Icon name="drill" />
  return <Icon name={'position' in stop ? 'position' : 'page'} />
}
