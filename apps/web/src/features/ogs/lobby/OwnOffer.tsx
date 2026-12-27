// Своя заявка: её видят все, согласиться может любой подходящий по силе.
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox, TextInput } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { makeOffer } from '../core/offers.ts'
import { useOgs } from '../core/session.ts'
import { gameBody, NEWCOMER, setOffer, TITLE, useChoice, usualKomi } from './choice.ts'
import { Panel } from './Panel.tsx'
import { Count, Line, Pick, TermsRows } from './Rows.tsx'
import type { Wait } from './use-wait.ts'
import { komiText } from './words.ts'

export function OwnOffer({ wait }: { wait: Wait }) {
  const { t } = useI18n()
  const { offer } = useChoice()
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const [isSent, setSent] = useState(false)
  const isLive = offer.pace !== 'correspondence'
  const make = async () => {
    setSent(false)
    const isMade = await wait.start(t('Ждём соперника'), () => makeOffer(null, gameBody(offer, rank), isLive))
    setSent(isMade && !isLive)
  }
  return (
    <Panel
      label={t('Своя заявка')}
      title={t('Своя заявка')}
      about={t('Её увидят все, кто ищет партию')}
      wait={wait}
      buttons={
        <>
          {isSent && <NoteBox small>{t('Заявка создана, ждать не нужно')}</NoteBox>}
          <Button variant="primary" wide disabled={isOffline || wait.isBusy} onClick={() => void make()}>
            {t('Создать')}
          </Button>
        </>
      }
    >
      <OfferRows>
        <Pick
          label={t('Сила')}
          options={[
            { value: true, label: t('Как у меня') },
            { value: false, label: t('Любая') },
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
  const { t } = useI18n()
  const { offer } = useChoice()
  const komi = offer.komi ?? usualKomi(offer)
  const isOwn = !offer.ranked && offer.handicap >= 0
  return (
    <>
      <Line label={t('Название')}>
        <TextInput
          aria-label={t('Название')}
          placeholder={TITLE}
          maxLength={50}
          autoComplete="off"
          value={offer.title}
          onChange={(event) => setOffer({ title: event.target.value })}
        />
      </Line>
      <TermsRows terms={offer} onChange={setOffer}>
        <Count
          label={t('Коми')}
          text={komiText(komi, offer.handicap)}
          canLess={isOwn && komi > 0.5}
          canMore={isOwn && komi < 20.5}
          onStep={(by) => setOffer({ komi: komi + by })}
        />
        {children}
      </TermsRows>
    </>
  )
}
