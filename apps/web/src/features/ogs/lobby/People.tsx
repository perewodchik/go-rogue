// Люди, которые ищут партию. Сначала те, кто сядет за доску сейчас, потом кто ходит раз в день.
import { useI18n } from '@tropa/i18n'
import { Button, Photo } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { canTake, type Offer, useOffers, watchOffers } from '../core/offers.ts'
import { useIcon } from '../core/people.ts'
import { useOgs } from '../core/session.ts'
import styles from './People.module.css'
import type { ListProps } from './target.ts'
import { timeText } from './words.ts'

const SHOWN = 5
export function People({ choice, onChoose }: ListProps) {
  const { t } = useI18n()
  const rows = useRows()
  const [isWhole, setWhole] = useState(false)
  return (
    <section className={styles['people']} aria-label={t('Ищут партию')}>
      <h2>{t('Ищут партию')}</h2>
      {rows?.length ? (
        <ul>
          {(isWhole ? rows : rows.slice(0, SHOWN)).map((offer) => (
            <li key={offer.id}>
              <Row
                offer={offer}
                isChosen={choice.kind === 'offer' && choice.offer.id === offer.id}
                onChoose={() => onChoose({ kind: 'offer', offer })}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles['empty']}>
          {rows
            ? t('Сейчас никто не ждёт. Создайте свою заявку или сыграйте с ботом.')
            : t('Подключаемся к OGS…')}
        </p>
      )}
      {rows && rows.length > SHOWN && (
        <Button onClick={() => setWhole(!isWhole)}>
          {isWhole ? t('Свернуть') : t('Показать всех, {n}', { n: rows.length })}
        </Button>
      )}
    </section>
  )
}

/** Гость видит всех, вошедший только тех, с кем может сыграть, и свои заявки. null: список не пришёл. */
function useRows(): Offer[] | null {
  const all = useOffers((state) => state.offers)
  const user = useOgs((state) => state.user)
  useEffect(watchOffers, [])
  if (!all) return null
  const mine = ({ author }: Offer) => Number(author.id === user?.id)
  const gap = ({ author }: Offer) => (user ? Math.abs(author.rank - user.rank) : 0)
  return all
    .filter((offer) => !user || mine(offer) || canTake(offer, user))
    .toSorted((a, b) => mine(b) - mine(a) || Number(b.isLive) - Number(a.isLive) || gap(a) - gap(b))
}

function Row({ offer, isChosen, onChoose }: { offer: Offer; isChosen: boolean; onChoose(): void }) {
  const { t } = useI18n()
  const { author, n, time, ranked, handicap } = offer
  const isMine = useOgs(({ user }) => user?.id === author.id)
  const icon = useIcon(author.id)
  return (
    <button type="button" aria-pressed={isChosen} onClick={onChoose}>
      <Photo src={icon} name={author.name} />
      <span>
        <b>{isMine ? t('Ваша заявка') : author.name}</b>
        <small>{rankText(author.rank)}</small>
      </span>
      <span>
        <b>{`${n}×${n}`}</b>
        <small>{timeText(time)}</small>
      </span>
      <span className={styles['tags']}>
        {ranked && <em>{t('рейтинг')}</em>}
        {handicap !== 0 && <em>{t('фора')}</em>}
      </span>
    </button>
  )
}
