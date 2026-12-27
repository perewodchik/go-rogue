import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { dropOffer, type Offer, takeOffer, useOffers } from '../core/offers.ts'
import { useIcon } from '../core/people.ts'
import { useOgs } from '../core/session.ts'
import { TITLE } from './choice.ts'
import { Panel } from './Panel.tsx'
import styles from './Setup.module.css'
import type { Wait } from './use-wait.ts'
import { offerFacts } from './words.ts'

/** Чужая заявка: на что соглашаемся. Своя: её можно снять. */
export function TakeOffer({ offer, wait }: { offer: Offer; wait: Wait }) {
  const { t } = useI18n()
  const { author } = offer
  const isMine = useOgs(({ user }) => user?.id === author.id)
  const isThere = useOffers(({ offers }) => !offers || offers.some(({ id }) => id === offer.id))
  const isOffline = useOgs(({ status }) => status !== 'on')
  const icon = useIcon(author.id)
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const act = async (what: () => Promise<unknown>) => {
    setBusy(true)
    setFlaw('')
    await what().catch((error: Error) => setFlaw(error.message))
    setBusy(false)
  }
  const take = async () => {
    await takeOffer(offer)
    open({ kind: 'live', id: offer.game })
  }
  const isLocked = isBusy || isOffline || !isThere
  return (
    <Panel
      label={t('Заявка')}
      title={isMine ? t('Ваша заявка') : author.name}
      about={isMine ? t('Её видят все на OGS') : rankText(author.rank)}
      photo={icon}
      wait={wait}
      buttons={
        isMine ? (
          <Button wide disabled={isLocked} onClick={() => void act(() => dropOffer(offer.id))}>
            {t('Снять заявку')}
          </Button>
        ) : (
          <Button variant="primary" wide disabled={isLocked} onClick={() => void act(take)}>
            {t('Сыграть')}
          </Button>
        )
      }
    >
      <Facts offer={offer} />
      {/* Пока смотрели, заявку приняли или сняли: OGS отвечает на это по-разному. */}
      {(!isThere || flaw) && (
        <NoteBox small tone="bad" role="alert">
          {isThere ? flaw : isMine ? t('Заявки больше нет.') : t('Эту партию уже забрали.')}
        </NoteBox>
      )}
    </Panel>
  )
}

function Facts({ offer }: { offer: Offer }) {
  const { t } = useI18n()
  const { title } = offer
  const facts = offerFacts(offer)
  if (title && title !== TITLE) facts.unshift([t('Название'), title])
  return (
    <dl className={styles['facts']}>
      {facts.map(([name, text]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}
