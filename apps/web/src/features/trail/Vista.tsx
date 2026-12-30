import { type District, program } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, findTheme } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { artUrl, type Saved, trailTheme, useIsNight } from '../../model/index.ts'
import { ChapterMenu } from './ChapterMenu.tsx'
import type { Frame, Vista as Seat } from './layout/frame.ts'
import { DistrictMenu } from './DistrictMenu.tsx'
import type { Travel } from './travel.ts'
import styles from './Vista.module.css'

/** Верх района: рисунок места и название поверх него. */
export function Vista(props: {
  district: District
  state: Saved
  frame: Frame
  seat: Seat
  onTravel?: Travel
  /** Позади ворот: по бокам отражения, чтобы у рисунка не было краёв. */
  isFlying?: boolean
}) {
  const { district, state, frame, seat, onTravel, isFlying } = props
  const { t } = useI18n()
  const isNight = useIsNight()
  const name = t(district.name)
  const place = {
    '--left': `${frame.left}px`,
    '--right': `${frame.right}px`,
    '--day-sky': findTheme(district.id).colors.sky,
    height: seat.low,
  } as CSSProperties
  return (
    <header className={cx(styles['vista'], isFlying && styles['flying'])} style={place}>
      <div className={cx(styles['window'], trailTheme(district.id, isNight).dusk && styles['dusk'])}>
        {isFlying && <Mirrors district={district} seat={seat} />}
        <img
          className={styles['art']}
          src={artUrl(district.picture)}
          alt={t('Рисунок: {t}', { t: name })}
          style={{ left: seat.left, top: seat.top, width: seat.w, height: seat.h }}
        />
      </div>
      <div className={styles['title']} data-title>
        <DistrictMenu here={district} state={state} onTravel={(to) => onTravel?.(to)} />
        <div className={styles['about']}>
          <span>{t('Темы для {k} кю', { k: kyuRange(district) })}</span>
          <i />
          <ChapterMenu here={district} state={state} />
        </div>
      </div>
    </header>
  )
}
const Mirrors = ({ district, seat }: { district: District; seat: Seat }) =>
  [-1, 1].map((side) => (
    <img
      key={side}
      className={styles['art']}
      src={artUrl(district.picture)}
      alt=""
      style={{
        left: seat.left + side * (seat.w - 1),
        top: seat.top,
        width: seat.w,
        height: seat.h,
        transform: 'scaleX(-1)',
      }}
    />
  ))
const kyuRange = (district: District): string =>
  program.find(({ number }) => number === district.stage)!.kyu.replace(/\s*кю$/, '')
