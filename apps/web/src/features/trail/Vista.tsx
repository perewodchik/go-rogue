import { type District, people } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { cx, findTheme } from '@tropa/ui'
import type { CSSProperties } from 'react'
import {
  artUrl,
  bossOf,
  rivalKyu,
  type Saved,
  trailTheme,
  useIsNight,
  WEAKEST_KYU,
} from '../../model/index.ts'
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
  const i18n = useI18n()
  const { t } = i18n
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
        <div className={styles['about']}>{hostText(district, i18n)}</div>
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
/** Хозяин главы и его измеренная сила на той доске, где с ним играют. */
function hostText(district: District, { t }: Translator): string {
  const host = bossOf(district)
  const duel = district.steps.find((step) => step.kind === 'duel' && step.boss)
  const size = (duel?.kind === 'duel' && duel.size) || 9
  const [who, k] = [t(people[host].name), rivalKyu(host, size)]
  const isWeak = !k || k > WEAKEST_KYU
  return isWeak ? t('Хозяин: {who}, новичок', { who }) : t('Хозяин: {who}, {k} кю', { who, k })
}
