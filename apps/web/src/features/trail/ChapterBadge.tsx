import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { chapterPercent, chapterRows, type Saved } from '../../model/index.ts'
import { ChapterSummary } from './ChapterSummary.tsx'
import styles from './DistrictMenu.module.css'
import type { RoadLayout } from './layout/types.ts'
import { spot } from './spot.ts'
import { usePopover } from './use-popover.ts'

interface ChapterBadgeProps {
  here: District
  state: Saved
  layout: RoadLayout
}
/** Кольцо в конце главы: какая часть пройдена. Сводка раскрывается вверх, посередине, как ворота. */
export function ChapterBadge({ here, state, layout }: ChapterBadgeProps) {
  const { t } = useI18n()
  const { isOpen, root, id, button } = usePopover()
  const { badge, gate } = layout
  const place = { ...spot(badge), '--r': `${badge.r}px`, '--mid': `${gate.x - badge.x}px` } as CSSProperties
  const percent = chapterPercent(chapterRows(state, here))
  return (
    <div ref={root} className={cx(styles['badge'], isOpen && styles['open'])} style={place}>
      <button {...button} aria-label={t('Глава пройдена на {n} %', { n: percent })}>
        <Ring r={badge.r} percent={percent} />
        {percent === 100 ? (
          <Icon name="passed" />
        ) : (
          <>
            <b>{t('{n} %', { n: percent })}</b>
            <Icon name="next" />
          </>
        )}
      </button>
      {isOpen && (
        <div id={id} role="dialog" aria-label={t('Сводка главы')} className={styles['list']}>
          <ChapterSummary district={here} state={state} />
        </div>
      )}
    </div>
  )
}

/** Где середина кольца: доля радиуса от края. */
const INSET = 0.16
function Ring({ r, percent }: { r: number; percent: number }) {
  return (
    <svg className={styles['ring']} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} aria-hidden="true">
      <circle r={r * (1 - INSET)} />
      {percent > 0 && (
        <circle
          r={r * (1 - INSET)}
          pathLength={100}
          strokeDasharray={`${percent} 100`}
          transform="rotate(-90)"
        />
      )}
    </svg>
  )
}
