// Партия по ссылке: условия и доска, какой она будет.
import { useI18n } from '@tropa/i18n'
import { type BoardView, wholeBoard } from '@tropa/board'
import { handicapPoints, otherColor } from '@tropa/go'
import { Button, NoteBox, StoneDot, TextInput } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { chosenName, getSaved, setHero, useAccount } from '../../model/index.ts'
import { openGame } from '../../nav/index.ts'
import { errorText, request } from '../../platform/index.ts'
import { PlainBoard } from '../../table/index.ts'
import { type FriendTerms, setFriend, type Side, useChoice, usualKomi } from './choice.ts'
import preview from './Preview.module.css'
import styles from './Setup.module.css'
import { Count, Row, TermsForm } from './TermsForm.tsx'
import { komiText } from './words.ts'

const LONGEST_NAME = 24

export function FriendGame() {
  const { t } = useI18n()
  const { friend } = useChoice()
  const isGuest = useAccount((account) => !account.user)
  const [name, setName] = useState(chosenName)
  const { invite, isBusy, flaw } = useInvite(friend, name)
  const komi = friend.komi ?? usualKomi(friend)
  return (
    <div className={styles['hall']}>
      <Preview terms={friend} name={name} />
      <section className={styles['card']} aria-label={t('Условия партии')}>
        <header className={styles['title']}>
          <h2>{t('Партия по ссылке')}</h2>
        </header>
        <div className={styles['terms']}>
          <TermsForm terms={friend} sizes={[9, 13, 19]} onChange={setFriend}>
            <Row
              label={t('Время')}
              options={[
                { value: 'day', label: t('День на ход') },
                { value: '10+5', label: t('10 мин') },
                { value: '20+10', label: t('20 мин') },
              ]}
              value={friend.clock}
              onChange={(clock) => setFriend({ clock })}
            />
          </TermsForm>
          <Count
            label={t('Коми')}
            text={komiText(komi)}
            canLess={komi > 0.5}
            canMore={komi < 20.5}
            onStep={(by) => setFriend({ komi: komi + by })}
          />
          {isGuest && <NameRow name={name} onChange={setName} />}
        </div>
        <div className={styles['foot']}>
          {flaw && (
            <NoteBox small tone="bad" role="alert">
              {flaw}
            </NoteBox>
          )}
          <Button variant="primary" wide icon="link" disabled={isBusy} onClick={invite}>
            {t('Создать ссылку')}
          </Button>
        </div>
      </section>
    </div>
  )
}

const NameRow = ({ name, onChange }: { name: string; onChange(name: string): void }) => {
  const { t } = useI18n()
  return (
    <label className={styles['row']}>
      <span>{t('Имя')}</span>
      <TextInput
        maxLength={LONGEST_NAME}
        autoComplete="nickname"
        placeholder={t('Гость')}
        value={name}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

/** Создаёт партию и сажает за доску: ссылка для друга уже там. */
function useInvite(terms: FriendTerms, typed: string) {
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const invite = async () => {
    setBusy(true)
    setFlaw('')
    const name = typed.trim()
    if (name && name !== getSaved().hero.name) setHero({ name })
    const { size: n, color, counting, handicap, clock } = terms
    const asked = { n, color, counting, handicap, clock, komi: terms.komi ?? usualKomi(terms) }
    try {
      const { game } = await request('POST /api/games', { ...asked, name, face: getSaved().hero.face })
      openGame(game.id, { screen: 'play', section: 'friend' })
    } catch (error) {
      setFlaw(errorText(error))
      setBusy(false)
    }
  }
  return { invite: () => void invite(), isBusy, flaw }
}

function Preview({ terms: { size, handicap, color }, name }: { terms: FriendTerms; name: string }) {
  const { t } = useI18n()
  const [board, setBoard] = useState<BoardView | null>(null)
  useEffect(() => {
    board?.setView(wholeBoard(size))
    board?.setStones(handicap < 2 ? [] : handicapPoints(size, handicap), [])
  }, [board, size, handicap])
  return (
    <section className={preview['preview']} aria-hidden="true">
      <Seat name={t('Друг')} color={color === '?' ? '?' : otherColor(color)} />
      <PlainBoard ref={setBoard} className={preview['board']} pad={20} />
      <Seat name={name.trim() || t('Вы')} color={color} />
    </section>
  )
}

const Seat = ({ name, color }: { name: string; color: Side }) => (
  <p>
    {color === '?' ? <i>?</i> : <StoneDot color={color} />}
    <b>{name}</b>
  </p>
)
