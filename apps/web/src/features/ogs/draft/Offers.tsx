// Кто сейчас ищет партию.
import { Button, cx, Icon, NoteBox, Segmented } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { canTake, dropOffer, type Offer, takeOffer, useOffers, watchOffers } from '../core/offers.ts'
import { useOgs } from '../core/session.ts'
import styles from './Offers.module.css'
import { offerFacts, timeText } from './words.ts'

const SHOWN = 6
const plural = (n: number) => (n ? ` · ${n}` : '')

/** isFree: сейчас никого не ждём, можно согласиться на чужую партию. */
export function Offers({ isFree }: { isFree: boolean }) {
  const all = useOffers((state) => state.offers)
  const { user, status } = useOgs()
  const [chosen, setChosen] = useState<boolean | null>(null)
  const [isWhole, setWhole] = useState(false)
  useEffect(watchOffers, [])
  // Гость видит всех, вошедший только тех, с кем может сыграть, и свои заявки.
  const open = (all ?? []).filter((offer) => !user || offer.author.id === user.id || canTake(offer, user))
  const live = open.filter(({ isLive }) => isLive)
  const slow = open.filter(({ isLive }) => !isLive)
  const isLive = chosen ?? (live.length > 0 || !slow.length)
  const mine = ({ author }: Offer) => Number(author.id === user?.id)
  const gap = ({ author }: Offer) => (user ? Math.abs(author.rank - user.rank) : 0)
  const rows = (isLive ? live : slow).toSorted((a, b) => mine(b) - mine(a) || gap(a) - gap(b))
  return (
    <section className={styles['offers']} aria-label="Ищут партию">
      <header>
        <h2>Ищут партию</h2>
        <Segmented
          tabs
          label="Какие партии"
          options={[
            { value: true, label: `Сейчас${plural(live.length)}` },
            { value: false, label: `Не спеша${plural(slow.length)}`, title: 'Ходят раз в день или реже' },
          ]}
          value={isLive}
          onChange={setChosen}
        />
      </header>
      {rows.length ? (
        <ul>
          {(isWhole ? rows : rows.slice(0, SHOWN)).map((offer) => (
            <Row key={offer.id} offer={offer} isMine={!!mine(offer)} canPlay={!!user && isFree} />
          ))}
        </ul>
      ) : (
        <p className={styles['empty']}>{emptyText(status !== 'on' || !all, isLive)}</p>
      )}
      {rows.length > SHOWN && (
        <Button onClick={() => setWhole(!isWhole)}>
          {isWhole ? 'Свернуть' : `Ещё ${rows.length - SHOWN}`}
        </Button>
      )}
    </section>
  )
}
const emptyText = (isLoading: boolean, isLive: boolean) =>
  isLoading
    ? 'Подключаемся к OGS…'
    : isLive
      ? 'Сейчас подходящих партий нет. Создайте свою или позовите бота.'
      : 'Неспешных партий сейчас нет.'

interface RowProps {
  offer: Offer
  isMine: boolean
  canPlay: boolean
}
function Row({ offer, isMine, canPlay }: RowProps) {
  const [isOpen, setOpen] = useState(false)
  const { author, n, time, ranked, handicap } = offer
  const extra = [ranked && 'рейтинг', handicap && 'фора'].filter(Boolean).join(', ')
  return (
    <li className={cx(isOpen && styles['open'], isMine && styles['mine'])}>
      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <span className={styles['who']}>
          <b>{isMine ? 'Ваша заявка' : author.name}</b>
          {!isMine && <small>{rankText(author.rank)}</small>}
        </span>
        <span className={styles['what']}>
          <b>{`${n}×${n}`}</b>
          <small>{timeText(time)}</small>
        </span>
        <em>{extra}</em>
        <Icon name="next" />
      </button>
      {isOpen && <Details {...{ offer, isMine, canPlay }} />}
    </li>
  )
}

function Details({ offer, isMine, canPlay }: RowProps) {
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const act = async (what: () => Promise<unknown>) => {
    setBusy(true)
    setFlaw('')
    try {
      await what()
    } catch (error) {
      // Пока смотрели, заявку приняли или сняли: OGS отвечает на это по-разному.
      const isThere = useOffers.getState().offers?.some(({ id }) => id === offer.id)
      setFlaw(isThere ? (error as Error).message : 'Эту партию уже забрали.')
      setBusy(false)
    }
  }
  const take = async () => {
    await takeOffer(offer)
    open({ kind: 'live', id: offer.game })
  }
  return (
    <div className={styles['details']}>
      <dl>
        {offerFacts(offer).map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {flaw && (
        <NoteBox small tone="bad" role="alert">
          {flaw}
        </NoteBox>
      )}
      {isMine ? (
        <Button wide disabled={isBusy} onClick={() => void act(() => dropOffer(offer.id))}>
          Снять заявку
        </Button>
      ) : (
        canPlay && (
          <Button variant="primary" wide disabled={isBusy} onClick={() => void act(take)}>
            Сыграть
          </Button>
        )
      )}
    </div>
  )
}
