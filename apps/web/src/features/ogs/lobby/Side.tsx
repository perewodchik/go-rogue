// Карточка партии: на широком окне справа от списка, на узком в листе снизу.
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { usePlace } from '../../../nav/index.ts'
import { BotTerms } from './BotTerms.tsx'
import { BottomSheet } from './BottomSheet.tsx'
import { CallPlayer } from './CallPlayer.tsx'
import { OwnOffer } from './OwnOffer.tsx'
import { WaitingLine } from './Panel.tsx'
import styles from './Side.module.css'
import { TakeOffer } from './TakeOffer.tsx'
import type { Target } from './target.ts'
import { useWait, type Wait } from './use-wait.ts'

export interface SideProps {
  choice: Target
  onChoose(choice: Target): void
  isNarrow: boolean
  /** Открыт ли лист. На широком окне листа нет. */
  isOpen: boolean
  onClose(): void
}
export function Side({ choice, onChoose, isNarrow, isOpen, onClose }: SideProps) {
  const { t } = useI18n()
  const own = useWait()
  const asked = useRef(choice)
  const isAway = usePlace(({ activity }) => !!activity)
  // Сели за доску: лист больше не нужен.
  useEffect(() => {
    if (isAway) onClose()
  }, [isAway, onClose])
  const wait: Wait = {
    ...own,
    start(text, ask) {
      asked.current = choice
      return own.start(text, ask)
    },
  }
  if (!isNarrow) return <Card choice={choice} wait={wait} />
  const close = () => {
    onClose()
    // Отказ уже прочли: в полоске он не нужен.
    if (own.flaw) own.stop()
  }
  return (
    <>
      <BottomSheet label={t('Условия партии')} isOpen={isOpen} onClose={close}>
        <Card choice={choice} wait={wait} />
      </BottomSheet>
      {!isOpen && <Strip wait={own} onOpen={() => onChoose(asked.current)} />}
    </>
  )
}

/** Лист свернули, а соперника ещё ждём: полоска внизу об этом помнит. */
function Strip({ wait: { waiting, flaw, stop }, onOpen }: { wait: Wait; onOpen(): void }) {
  const { t } = useI18n()
  if (!waiting && !flaw) return null
  return (
    <div className={styles['place']}>
      <div className={styles['strip']}>
        {waiting ? (
          <WaitingLine waiting={waiting} onStop={stop} onOpen={onOpen} />
        ) : (
          <div className={styles['flaw']} role="alert">
            <p>{flaw}</p>
            <Button onClick={stop}>{t('Понятно')}</Button>
          </div>
        )}
      </div>
    </div>
  )
}

function Card({ choice, wait }: { choice: Target; wait: Wait }) {
  if (choice.kind === 'offer') return <TakeOffer key={choice.offer.id} offer={choice.offer} wait={wait} />
  if (choice.kind === 'bot') return <BotTerms id={choice.id} wait={wait} />
  if (choice.kind === 'call') return <CallPlayer wait={wait} />
  return <OwnOffer wait={wait} />
}
