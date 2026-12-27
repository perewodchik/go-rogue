// Своя заявка: её видят все, согласиться может любой подходящий по силе.
import { Button, NoteBox, TextInput } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { makeOffer } from '../core/offers.ts'
import { findRival } from '../core/seek.ts'
import { useOgs } from '../core/session.ts'
import { gameBody, NEWCOMER, setOffer, TITLE, useChoice, usualKomi } from './choice.ts'
import { Panel } from './Panel.tsx'
import { Count, Line, Pick, TermsRows } from './Rows.tsx'
import styles from './Setup.module.css'
import type { Wait } from './use-wait.ts'
import { komiText } from './words.ts'

export function OwnOffer({ wait }: { wait: Wait }) {
  const { offer } = useChoice()
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const [isSent, setSent] = useState(false)
  const { pace, size } = offer
  const isLive = pace !== 'correspondence'
  const isLocked = isOffline || wait.isBusy
  const make = async () => {
    setSent(false)
    const isMade = await wait.start('Ждём соперника', () => makeOffer(null, gameBody(offer, rank), isLive))
    setSent(isMade && !isLive)
  }
  const find = () => {
    if (isLive) void wait.start('Ищем соперника', () => findRival({ n: size, speed: pace }))
  }
  return (
    <Panel
      label="Своя заявка"
      title="Своя заявка"
      about="Её увидят все, кто ищет партию"
      wait={wait}
      buttons={
        <>
          {isSent && <NoteBox small>Заявка создана, ждать не нужно</NoteBox>}
          <div className={styles['buttons']}>
            <Button variant="primary" wide disabled={isLocked} onClick={() => void make()}>
              Создать заявку
            </Button>
            {isLive && (
              <Button
                disabled={isLocked}
                title="OGS сам найдёт соперника на этой доске. Цвет, правила и фору выберет он."
                onClick={find}
              >
                Подобрать
              </Button>
            )}
          </div>
        </>
      }
    >
      <OfferRows>
        <Pick
          label="Сила"
          options={[
            { value: true, label: 'Как у меня' },
            { value: false, label: 'Любая' },
          ]}
          value={offer.isNear}
          onChange={(isNear) => setOffer({ isNear })}
        />
      </OfferRows>
    </Panel>
  )
}

/** Условия для человека: название, коми и всё общее. */
export function OfferRows({ children }: { children?: ReactNode }) {
  const { offer } = useChoice()
  const komi = offer.komi ?? usualKomi(offer)
  const isOwn = !offer.ranked && offer.handicap >= 0
  return (
    <>
      <Line label="Название">
        <TextInput
          aria-label="Название"
          placeholder={TITLE}
          maxLength={50}
          autoComplete="off"
          value={offer.title}
          onChange={(event) => setOffer({ title: event.target.value })}
        />
      </Line>
      <TermsRows terms={offer} onChange={setOffer}>
        <Count
          label="Коми"
          text={offer.handicap < 0 ? 'По силе' : komiText(komi)}
          canLess={isOwn && komi > 0.5}
          canMore={isOwn && komi < 20.5}
          onStep={(by) => setOffer({ komi: komi + by })}
        />
        {children}
      </TermsRows>
    </>
  )
}
