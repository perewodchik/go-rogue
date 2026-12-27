// Новая страница OGS: люди, которые ищут партию, своя заявка и боты.
import { cx, Segmented } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { hold } from '../core/link.ts'
import { useOgs } from '../core/session.ts'
import { LiveNow } from '../lobby/LiveNow.tsx'
import { LoginCard } from '../lobby/LoginCard.tsx'
import { Account, StartedGames } from '../lobby/QuickGame.tsx'
import { Bots } from './Bots.tsx'
import { Offers } from './Offers.tsx'
import styles from './OgsDraft.module.css'
import { OwnOffer } from './OwnOffer.tsx'
import setup from './Setup.module.css'
import { useWait } from './use-wait.ts'

/** past: карточка законченных партий. Ник вошедшего она подставит сама. */
export default function OgsDraft({ past }: { past(name: string): ReactNode }) {
  const { isLogged, user } = useOgs()
  useEffect(hold, [])
  return (
    <div className={styles['ogs']}>
      {isLogged ? (
        <Play />
      ) : (
        <div className={cx(setup['hall'], styles['guest'])}>
          <Offers isFree />
          <LoginCard />
        </div>
      )}
      <div className={styles['more']}>
        <LiveNow />
        {past(user?.name ?? '')}
      </div>
    </div>
  )
}

function Play() {
  const [isBots, setBots] = useState(false)
  const wait = useWait()
  return (
    <>
      <header className={styles['top']}>
        <Segmented
          tabs
          label="С кем играть на OGS"
          options={[
            { value: false, label: 'Люди', disabled: !!wait.waiting && isBots },
            { value: true, label: 'Боты', disabled: !!wait.waiting && !isBots },
          ]}
          value={isBots}
          onChange={setBots}
        />
        <Account />
      </header>
      <div className={styles['started']}>
        <StartedGames />
      </div>
      {isBots ? (
        <Bots wait={wait} />
      ) : (
        <div className={setup['hall']}>
          <Offers isFree={!wait.waiting} />
          <OwnOffer wait={wait} />
        </div>
      )}
    </>
  )
}
