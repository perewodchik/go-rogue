// Рисунок другого района позади страницы.
// Пока страница пролетает мимо вместе с воротами, он растёт до своей величины.
import type { District } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import type { Saved } from '../../../model/index.ts'
import { browserRuler } from '../browser-ruler.ts'
import { roadOutline } from '../landscape/road-band.ts'
import type { Frame, Vista as Seat } from '../layout/frame.ts'
import { layRoad } from '../layout/lay-road.ts'
import { stopsOf } from '../stops.ts'
import { terrains } from '../terrain.ts'
import { Vista } from '../Vista.tsx'
import styles from './flight.module.css'

interface FarLayerProps {
  district: District
  state: Saved
  frame: Frame
  seat: Seat
}
export function FarLayer({ district, state, frame, seat }: FarLayerProps) {
  return (
    <div className={styles['far']} data-far>
      <Vista {...{ district, state, frame, seat }} isFlying />
      <i style={{ top: seat.low - 4 }} />
      {district.steps.length > 0 && <FarRoad {...{ district, state, frame, seat }} />}
    </div>
  )
}
function FarRoad({ district, state, frame, seat }: FarLayerProps) {
  const place = { frame, vista: seat, terrain: terrains[district.id] }
  const outline = roadOutline(layRoad(stopsOf(state, district, i18n.now), place, browserRuler()))
  return (
    <svg
      className={styles['road']}
      width={frame.page}
      height="1200"
      viewBox={`${-frame.center} 0 ${frame.page} 1200`}
      style={{ top: seat.low }}
    >
      <path d={outline} fill="var(--road2)" transform="translate(0 7)" />
      <path d={outline} fill="var(--road)" />
    </svg>
  )
}
