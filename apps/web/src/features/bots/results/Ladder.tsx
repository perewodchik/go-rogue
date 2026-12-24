import { people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf } from '../../../model/index.ts'
import { ladder } from '../core/bots.ts'
import type { BotGame } from '../core/ledger.ts'
import { rate, type Rating } from '../core/rating.ts'
import { checkOrder } from '../core/score.ts'
import styles from './Ladder.module.css'
import { OrderCheck } from './OrderCheck.tsx'

/** Рейтинг в порядке тропы. Если гипотеза верна, полоски идут лесенкой слева направо. */
export function Ladder({ games }: { games: readonly BotGame[] }) {
  const { t } = useI18n()
  const ratings = rate(ladder, games)
  const reach = Math.max(200, ...ratings.map(({ elo, error }) => Math.abs(elo) + error))
  return (
    <>
      <h2>{t('Лестница силы')}</h2>
      <OrderCheck checks={checkOrder(ladder, games)} />
      <p className={styles['note']}>
        {t('Рейтинг Эло по всем партиям, ноль это середина. Тонкая черта показывает погрешность.')}
      </p>
      <ol className={styles['ladder']}>
        {ladder.map((id) => {
          const rating = ratings.find((rating) => rating.id === id)
          return (
            <li key={id}>
              <Portrait {...faceOf(id)} />
              <b>{t(people[id].name)}</b>
              {rating ? <Bar {...rating} reach={reach} /> : <small>{t('партий пока нет')}</small>}
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** reach: сколько очков от середины до края. */
function Bar({ elo, error, reach }: Rating & { reach: number }) {
  const place = (value: number) => `${50 + (value / reach) * 50}%`
  const look = {
    '--from': place(Math.min(0, elo)),
    '--to': place(Math.max(0, elo)),
    '--low': place(elo - error),
    '--high': place(elo + error),
  } as CSSProperties
  return (
    <>
      <span className={styles['bar']} style={look}>
        <i className={styles['value']} />
        <i className={styles['error']} />
      </span>
      <output>
        {elo > 0 ? `+${elo}` : `${elo}`.replace('-', '−')} <small>±{error}</small>
      </output>
    </>
  )
}
