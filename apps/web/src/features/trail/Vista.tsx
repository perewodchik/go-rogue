import { type District, districts } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { artUrl, type Saved, stagesOf } from '../../model/index.ts'
import type { Frame, Vista as Seat } from './layout/frame.ts'
import { DistrictMenu } from './DistrictMenu.tsx'
import { districtText } from './texts.ts'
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
  const name = t(district.name)
  const place = {
    '--left': `${frame.left}px`,
    '--right': `${frame.right}px`,
    height: seat.low,
  } as CSSProperties
  const hop = (to: District | undefined, icon: 'prev' | 'next') =>
    !!to && !frame.left && <Hop to={to} icon={icon} onTravel={onTravel} />
  const at = districts.indexOf(district)
  return (
    <header className={cx(styles['vista'], isFlying && styles['flying'])} style={place}>
      <div className={styles['window']}>
        {isFlying && <Mirrors district={district} seat={seat} />}
        <img
          className={styles['art']}
          src={artUrl(district.picture)}
          alt={t('Рисунок: {t}', { t: name })}
          style={{ left: seat.left, top: seat.top, width: seat.w, height: seat.h }}
        />
      </div>
      <div className={styles['title']} data-title>
        <div>
          {hop(districts[at - 1], 'prev')}
          <DistrictMenu here={district} state={state} onTravel={(to) => onTravel?.(to)} />
          {hop(districts[at + 1], 'next')}
        </div>
        <p>
          {t('{k} кю', { k: kyuRange(district) })}
          <i />
          {districtText(state, district, i18n)}
        </p>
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
  district.id === 'salon' ? '6–2' : stagesOf(district)[0]!.kyu.replace(/\s*кю$/, '')

function Hop({ to, icon, onTravel }: { to: District; icon: 'prev' | 'next'; onTravel?: Travel }) {
  const { t } = useI18n()
  const name = t(to.name)
  return (
    <button
      type="button"
      className={styles['hop']}
      aria-label={name}
      title={name}
      onClick={() => onTravel?.(to)}
    >
      <Icon name={icon} />
    </button>
  )
}
