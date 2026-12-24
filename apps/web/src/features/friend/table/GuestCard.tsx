import { heroes, type HeroId } from '@tropa/content'
import { otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { Button, Chips, NoteBox, TextInput } from '@tropa/ui'
import { type CSSProperties, type FormEvent, useState } from 'react'
import { useStore } from 'zustand'
import { artUrl, chosenName, seatName, useAccount } from '../../../model/index.ts'
import { loginThenGame } from '../../../nav/index.ts'
import { LangPicker, PairSheet, SheetEnd } from '../../../table/index.ts'
import { termsText } from '../game-terms.ts'
import { StoneOf } from '../StoneOf.tsx'
import { introduce } from '../who.ts'
import styles from './Cards.module.css'
import type { FriendSession } from './FriendSession.ts'
import sheet from './FriendSheet.module.css'

/** Имя, набранное на приглашении, помним, пока открыта страница. */
let typed: string | null = null

/** Приглашение глазами друга: кто зовёт, на каких условиях, как назваться. */
export function GuestCard({ session }: { session: FriendSession }) {
  const i18n = useI18n()
  const { t } = i18n
  const game = useStore(session.state, (state) => state.game)
  const isGuest = useAccount((account) => !account.user)
  const [name, setName] = useState(() => typed ?? chosenName())
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const sit = async (event: FormEvent) => {
    event.preventDefault()
    if (isBusy) return
    setBusy(true)
    const wrong = await session.join(introduce(name))
    if (!wrong) return
    setFlaw(wrong)
    setBusy(false)
  }
  return (
    <PairSheet tall className={sheet['guest']}>
      <div className={sheet['inside']}>
        <form className={styles['hello']} onSubmit={(event) => void sit(event)}>
          <Host game={game} />
          <LangPicker className={styles['langs']} />
          <MyColor color={game.color} />
          <Chips items={termsText({ ...game, clock: game.clock?.kind ?? 'none' }, i18n)} />
          {isGuest && (
            <label className={styles['name']}>
              <span>{t('Как вас называть')}</span>
              <TextInput
                maxLength={24}
                autoComplete="nickname"
                placeholder={t('Гость')}
                value={name}
                onChange={(event) => setName((typed = event.target.value))}
              />
            </label>
          )}
          {flaw && (
            <NoteBox small tone="bad" role="alert">
              {flaw}
            </NoteBox>
          )}
          <SheetEnd>
            <Button type="submit" variant="primary" wide disabled={isBusy}>
              {t('Сесть за доску')}
            </Button>
          </SheetEnd>
          {isGuest && (
            <p className={styles['login']}>
              {t('Аккаунт не нужен. Если он есть, войдите сначала, и партия попадёт в историю.')}{' '}
              <button type="button" onClick={() => loginThenGame(session.id)}>
                {t('Войти')}
              </button>
            </p>
          )}
        </form>
      </div>
    </PairSheet>
  )
}

function Host({ game: { host, again } }: { game: GameView }) {
  const { t } = useI18n()
  const color = heroes[host.face as HeroId] ?? 'var(--ground2)'
  return (
    <figure className={styles['foe']} style={{ '--c': color } as CSSProperties}>
      <img src={artUrl(host.face)} alt="" />
      <figcaption>
        {seatName(host)}
        <small>{again ? t('Зовёт сыграть ещё раз') : t('Зовёт сыграть в го')}</small>
      </figcaption>
    </figure>
  )
}

/** color: цвет хозяина. */
function MyColor({ color }: Pick<GameView, 'color'>) {
  const { t } = useI18n()
  const mine = color === '?' ? '?' : otherColor(color)
  const words = {
    '?': t('Цвет решит жребий'),
    B: t('Вы играете чёрными'),
    W: t('Вы играете белыми'),
  }
  return (
    <p className={styles['color']}>
      <StoneOf color={mine} />
      <b>{words[mine]}</b>
    </p>
  )
}
