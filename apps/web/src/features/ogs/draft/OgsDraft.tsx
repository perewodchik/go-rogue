// Новая страница OGS. Слева все, с кем можно сыграть, справа одна карточка: партия, которую сейчас
// собирают. На узком окне карточка выезжает листом снизу.
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { useMedia } from '../../../platform/index.ts'
import { hold } from '../core/link.ts'
import { useOgs } from '../core/session.ts'
import { LoginCard } from '../lobby/LoginCard.tsx'
import { Account } from '../lobby/QuickGame.tsx'
import { Bots } from './Bots.tsx'
import styles from './OgsDraft.module.css'
import { People } from './People.tsx'
import { Side } from './Side.tsx'
import { Start } from './Start.tsx'
import { Started } from './Started.tsx'
import type { OgsUser } from '../core/types.ts'
import type { Target } from './target.ts'
import { Watch } from './Watch.tsx'

export interface OgsDraftProps {
  /** Законченные партии. account: кто вошёл. */
  past(user: OgsUser | null, account: ReactNode): ReactNode
}
export default function OgsDraft({ past }: OgsDraftProps) {
  const { isLogged, user } = useOgs()
  const [choice, setChoice] = useState<Target>({ kind: 'own' })
  const [isOpen, setOpen] = useState(false)
  const isNarrow = useMedia('(max-width: 980px)')
  const close = useCallback(() => setOpen(false), [])
  const side = useRef<HTMLDivElement>(null)
  useEffect(hold, [])
  const choose = (next: Target) => {
    setChoice(next)
    // Гость сначала входит: показываем, где.
    if (!isLogged) side.current!.querySelector<HTMLElement>('input')?.focus()
    else setOpen(isNarrow)
  }
  return (
    <div className={styles['ogs']}>
      {isLogged && <Started />}
      <div className={styles['hall']} data-guest={!isLogged || undefined}>
        <div className={styles['list']}>
          {isLogged && <Start onChoose={choose} />}
          <People choice={choice} onChoose={choose} />
          <Bots choice={choice} onChoose={choose} />
          <div className={styles['past']}>{past(isLogged ? user : null, <Account />)}</div>
          <Watch />
        </div>
        <div ref={side} className={styles['side']}>
          {isLogged ? (
            <Side choice={choice} onChoose={choose} isNarrow={isNarrow} isOpen={isOpen} onClose={close} />
          ) : (
            <LoginCard />
          )}
        </div>
      </div>
    </div>
  )
}
