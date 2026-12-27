// Люди, которые ищут партию. Сначала те, кто сядет за доску сейчас, потом кто ходит раз в день.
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
  const isLogged = useOgs((state) => state.isLogged)
  const rows = useRows()
  const [isWhole, setWhole] = useState(false)
  const pick = (kind: 'own' | 'call', name: string) => (
    <Button aria-pressed={choice.kind === kind} onClick={() => onChoose({ kind })}>
      {name}
    </Button>
  )
  return (
    <section className={styles['people']} aria-label="Ищут партию">
      <header>
        <h2>Ищут партию</h2>
        {isLogged && (
          <div>
            {pick('own', 'Своя заявка')}
            {pick('call', 'Позвать по нику')}
          </div>
        )}
      </header>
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
          {rows ? 'Сейчас никто не ждёт. Создайте свою заявку или сыграйте с ботом.' : 'Подключаемся к OGS…'}
        </p>
      )}
      {rows && rows.length > SHOWN && (
        <Button onClick={() => setWhole(!isWhole)}>
          {isWhole ? 'Свернуть' : `Показать всех, ${rows.length}`}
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
  const { author, n, time, ranked, handicap } = offer
  const isMine = useOgs(({ user }) => user?.id === author.id)
  const icon = useIcon(author.id)
  return (
    <button type="button" aria-pressed={isChosen} onClick={onChoose}>
      <Photo src={icon} name={author.name} />
      <span>
        <b>{isMine ? 'Ваша заявка' : author.name}</b>
        <small>{rankText(author.rank)}</small>
      </span>
      <span>
        <b>{`${n}×${n}`}</b>
        <small>{timeText(time)}</small>
      </span>
      <span className={styles['tags']}>
        {ranked && <em>рейтинг</em>}
        {handicap !== 0 && <em>фора</em>}
      </span>
    </button>
  )
}
