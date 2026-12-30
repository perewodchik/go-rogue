import { MiniBoard } from '@tropa/board'
import { pointAt } from '@tropa/go'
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
/** Ждём за доской из этого зала: на неё по одному ложатся камни. */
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
    <>
      <div className={styles['seek']} role="status">
        {hall && <WaitingTable n={hall.n} second={Math.floor(passed / 1000)} />}
        <p>
          <b>{t('Ищем соперника')}</b>
          <span aria-hidden>{clockText(Math.floor(passed / 1000))}</span>
          {hall && <small>{`${hall.n}×${hall.n}, ${hallTime(hall)}`}</small>}
        </p>
        {till && <i className={styles['bar']} style={{ '--part': part } as CSSProperties} />}
      </div>
      <Button wide onClick={onStop}>
        {t('Отменить')}
      </Button>
    </>
  )
}

/** Начало партии: углы по очереди, потом заново. */
function WaitingTable({ n, second }: { n: number; second: number }) {
  const [near, far] = [n > 9 ? 3 : 2, n - (n > 9 ? 4 : 3)]
  const corners = [pointAt(far, near), pointAt(near, far), pointAt(far, far), pointAt(near, near)]
  const laid = corners.slice(0, (second % corners.length) + 1)
  const [black, white] = [0, 1].map((side) => laid.filter((_, i) => i % 2 === side))
  const position = { size: n, black: black!, white: white!, window: [0, 0, n - 1, n - 1] as const }
  return <MiniBoard position={position} size={112} />
}
