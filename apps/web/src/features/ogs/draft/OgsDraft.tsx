// Новая страница OGS. Слева все, с кем можно сыграть, справа одна карточка: партия, которую сейчас собирают.
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { hold } from '../core/link.ts'
import { useOgs } from '../core/session.ts'
import { LoginCard } from '../lobby/LoginCard.tsx'
import { Account } from '../lobby/QuickGame.tsx'
import { Bots } from './Bots.tsx'
import { BotTerms } from './BotTerms.tsx'
import { CallPlayer } from './CallPlayer.tsx'
import styles from './OgsDraft.module.css'
import { OwnOffer } from './OwnOffer.tsx'
import { People } from './People.tsx'
import { Started } from './Started.tsx'
import { TakeOffer } from './TakeOffer.tsx'
import type { Target } from './target.ts'
import { useWait } from './use-wait.ts'
import { Watch } from './Watch.tsx'

export interface OgsDraftProps {
  /** Законченные партии. account: кто вошёл. */
  past(name: string, account: ReactNode): ReactNode
}
export default function OgsDraft({ past }: OgsDraftProps) {
  const { isLogged, user } = useOgs()
  const [choice, setChoice] = useState<Target>({ kind: 'own' })
  const side = useRef<HTMLDivElement>(null)
  useEffect(hold, [])
  const choose = (next: Target) => {
    setChoice(next)
    // Гость сначала входит: показываем, где.
    if (!isLogged) side.current!.querySelector<HTMLElement>('input')?.focus()
    // На узком окне карточка ниже списка, поэтому подводим к ней.
    else if (matchMedia('(max-width: 980px)').matches)
      requestAnimationFrame(() => side.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }
  return (
    <div className={styles['ogs']}>
      {isLogged && <Started />}
      <div className={styles['hall']} data-guest={!isLogged || undefined}>
        <div className={styles['list']}>
          <People choice={choice} onChoose={choose} />
          <Bots choice={choice} onChoose={choose} />
          <div className={styles['past']}>{past(user?.name ?? '', <Account />)}</div>
          <Watch />
        </div>
        <div ref={side} className={styles['side']}>
          {isLogged ? <Side choice={choice} /> : <LoginCard />}
        </div>
      </div>
    </div>
  )
}

function Side({ choice }: { choice: Target }) {
  const wait = useWait()
  if (choice.kind === 'offer') return <TakeOffer key={choice.offer.id} offer={choice.offer} wait={wait} />
  if (choice.kind === 'bot') return <BotTerms id={choice.id} wait={wait} />
  if (choice.kind === 'call') return <CallPlayer wait={wait} />
  return <OwnOffer wait={wait} />
}
