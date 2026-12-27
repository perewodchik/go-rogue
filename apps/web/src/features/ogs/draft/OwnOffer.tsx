// Своя заявка: для всех или для одного игрока по нику.
import { Button, NoteBox, TextInput } from '@tropa/ui'
import { useState } from 'react'
import { makeOffer } from '../core/offers.ts'
import { findPlayer, findRival } from '../core/seek.ts'
import { useOgs } from '../core/session.ts'
import { gameBody, setOffer, useChoice, usualKomi } from './choice.ts'
import { Foot } from './Foot.tsx'
import { Count, Line, Pick, TermsRows } from './Rows.tsx'
import styles from './Setup.module.css'
import type { Wait } from './use-wait.ts'
import { komiText } from './words.ts'

const NEWCOMER = 8

export function OwnOffer({ wait }: { wait: Wait }) {
  const { offer } = useChoice()
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const [typed, setTyped] = useState('')
  const [sent, setSent] = useState('')
  const { pace, size } = offer
  const name = typed.trim()
  const isLive = pace !== 'correspondence'
  const isLocked = isOffline || wait.isBusy
  const make = async () => {
    setSent('')
    const isMade = await wait.start(name ? `Зовём ${name}` : 'Ждём соперника', async () => {
      const rival = name ? await findPlayer(name) : null
      return makeOffer(rival, gameBody(name ? { ...offer, isNear: false } : offer, rank), isLive)
    })
    if (isMade && !isLive) setSent(name ? `Вызов отправлен: ${name}` : 'Заявка создана, ждать не нужно')
  }
  const find = () => {
    if (isLive) void wait.start('Ищем соперника', () => findRival({ n: size, speed: pace }))
  }
  return (
    <section className={styles['card']} aria-label="Своя заявка">
      <h2>Своя заявка</h2>
      <div className={styles['terms']}>
        <Line label="Кому">
          <TextInput
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            aria-label="Кому"
            placeholder="Всем. Или впишите ник"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </Line>
        <OfferRows forAll={!name} />
      </div>
      <Foot wait={wait}>
        {sent && <NoteBox small>{sent}</NoteBox>}
        <div className={styles['buttons']}>
          <Button variant="primary" wide disabled={isLocked} onClick={() => void make()}>
            {name ? `Позвать ${name}` : 'Создать заявку'}
          </Button>
          {!name && isLive && (
            <Button disabled={isLocked} title="OGS сам найдёт соперника по доске и времени" onClick={find}>
              Подобрать
            </Button>
          )}
        </div>
      </Foot>
    </section>
  )
}

/** forAll: заявку увидят все, поэтому выбирают и силу соперника. */
function OfferRows({ forAll }: { forAll: boolean }) {
  const { offer } = useChoice()
  const komi = offer.komi ?? usualKomi(offer)
  const isOwn = !offer.ranked && offer.handicap >= 0
  return (
    <TermsRows terms={offer} onChange={setOffer}>
      <Count
        label="Коми"
        text={offer.handicap < 0 ? 'По силе' : komiText(komi)}
        canLess={isOwn && komi > 0.5}
        canMore={isOwn && komi < 20.5}
        onStep={(by) => setOffer({ komi: komi + by })}
      />
      {forAll && (
        <Pick
          label="Сила"
          options={[
            { value: true, label: 'Как у меня' },
            { value: false, label: 'Любая' },
          ]}
          value={offer.isNear}
          onChange={(isNear) => setOffer({ isNear })}
        />
      )}
    </TermsRows>
  )
}
