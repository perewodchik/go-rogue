import { useI18n } from '@tropa/i18n'
import type { FoxHall, FoxSearch } from '@tropa/protocol'
import { Button } from '@tropa/ui'
import { type CSSProperties, useEffect, useState } from 'react'
import { clockText } from '../../../table/index.ts'
import { useFox } from '../core/session.ts'
import { hallTime } from '../core/words.ts'
import styles from './FoxPane.module.css'

const TICK = 500
interface SeekingProps {
  search: FoxSearch
  halls: FoxHall[]
  onStop(): void
}
/** Ждём за накрытым столом: на доску по очереди ложатся камни, а место напротив пустует. */
export function Seeking({ search: { hall: id, since, till }, halls, onStop }: SeekingProps) {
  const { t } = useI18n()
  const drift = useFox((state) => state.drift)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK)
    return () => clearInterval(timer)
  }, [])
  const hall = halls.find((one) => one.id === id)
  const passed = Math.max(0, now + drift - since)
  const part = till ? Math.min(1, passed / (till - since)) : 0
  return (
    <div className={styles['seek']} role="status">
      <WaitingTable />
      <p>
        <b>{t('Ищем соперника')}</b>
        <span aria-hidden>{clockText(Math.floor(passed / 1000))}</span>
        {hall && <small>{`${hall.n}×${hall.n}, ${hallTime(hall)}`}</small>}
        {!!hall?.people && (
          <small>
            {t('в этом зале {n} человек|в этом зале {n} человека|в этом зале {n} человек', {
              n: hall.people,
            })}
          </small>
        )}
      </p>
      <Button onClick={onStop}>{t('Отменить')}</Button>
      {till && <i className={styles['bar']} style={{ '--part': part } as CSSProperties} />}
    </div>
  )
}

/** Обычное начало: угол, угол, подход, ответ. */
const STONES = [
  [3, 1],
  [1, 3],
  [3, 3],
  [1, 1],
  [2, 3],
  [3, 2],
] as const
const CELL = 30
const EDGE = 5 * CELL

function WaitingTable() {
  const lines = Array.from({ length: 5 }, (_, i) => {
    const at = CELL * (i + 0.5)
    return `M${at} ${CELL / 2}V${EDGE - CELL / 2}M${CELL / 2} ${at}H${EDGE - CELL / 2}`
  }).join('')
  return (
    <svg className={styles['waiting']} viewBox={`-60 0 ${EDGE + 120} ${EDGE}`} aria-hidden="true">
      <ellipse cx="-32" cy={EDGE / 2} rx="20" ry="26" fill="var(--accent)" />
      <ellipse className={styles['empty']} cx={EDGE + 32} cy={EDGE / 2} rx="20" ry="26" />
      <rect width={EDGE} height={EDGE} rx="12" fill="#ebc487" />
      <path d={lines} stroke="#8a5f2f" strokeWidth="1.6" strokeLinecap="round" />
      {STONES.map(([x, y], i) => (
        <circle
          key={i}
          className={styles['laid']}
          style={{ '--i': i } as CSSProperties}
          cx={CELL * (x + 0.5)}
          cy={CELL * (y + 0.5)}
          r="13"
          fill={i % 2 ? '#fbf7ec' : '#22283f'}
        />
      ))}
    </svg>
  )
}
