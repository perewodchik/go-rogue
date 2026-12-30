// Залы Fox: все доски и темпы сразу, у каждого сколько в нём сейчас людей.
import { useI18n } from '@tropa/i18n'
import type { FoxHall } from '@tropa/protocol'
import { chooseHall } from '../core/halls.ts'
import { hallName, hallTime } from '../core/words.ts'
import styles from './FoxPane.module.css'

const peopleIn = (halls: readonly FoxHall[]): number =>
  halls.reduce((sum, { people }) => sum + (people ?? 0), 0)

export function Halls({ halls, chosen }: { halls: FoxHall[]; chosen: FoxHall }) {
  const { t, num } = useI18n()
  const all = peopleIn(halls)
  return (
    <fieldset className={styles['halls']}>
      <legend>
        {t('Залы')}
        {all > 0 && (
          <small>
            {t('сейчас в них {n} человек|сейчас в них {n} человека|сейчас в них {n} человек', { n: all })}
          </small>
        )}
      </legend>
      {[...new Set(halls.map(({ n }) => n))].map((n) => {
        const own = halls.filter((hall) => hall.n === n)
        return (
          <div key={n} className={styles['room']}>
            <p>
              <Grid n={n} />
              <b>{`${n}×${n}`}</b>
            </p>
            <div>
              {own.map((hall) => (
                <label key={hall.id} className={styles['hall']}>
                  <input
                    type="radio"
                    name="fox-hall"
                    aria-label={`${n}×${n}, ${hallName(hall)}, ${hallTime(hall)}`}
                    checked={hall.id === chosen.id}
                    onChange={() => chooseHall(hall)}
                  />
                  <span>
                    <b>{hallName(hall)}</b>
                    <small>{hallTime(hall)}</small>
                  </span>
                  {hall.people !== null && (
                    <em title={t('в зале')}>
                      <i />
                      {num(hall.people)}
                    </em>
                  )}
                </label>
              ))}
            </div>
          </div>
        )
      })}
    </fieldset>
  )
}

const SIDE = 44
/** Доска зала: чем она больше, тем чаще линии. */
function Grid({ n }: { n: number }) {
  const lines = Math.round(n / 3)
  const step = SIDE / (lines + 1)
  const d = Array.from({ length: lines }, (_, i) => {
    const at = step * (i + 1)
    return `M${at} ${step}V${SIDE - step}M${step} ${at}H${SIDE - step}`
  }).join('')
  return (
    <svg viewBox={`0 0 ${SIDE} ${SIDE}`} aria-hidden="true">
      <rect width={SIDE} height={SIDE} rx="8" fill="var(--board, #ebc487)" />
      <path d={d} stroke="#8a5f2f" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  )
}
