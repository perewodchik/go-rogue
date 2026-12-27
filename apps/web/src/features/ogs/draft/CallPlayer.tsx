// Вызов одному игроку. Сначала находим его и показываем, кто это, и только потом зовём.
import { Button, NoteBox, Photo, TextInput } from '@tropa/ui'
import { useRef, useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { makeOffer } from '../core/offers.ts'
import { lookUp, type Person } from '../core/people.ts'
import { useOgs } from '../core/session.ts'
import { gameBody, NEWCOMER, useChoice } from './choice.ts'
import { OfferRows } from './OwnOffer.tsx'
import { Panel } from './Panel.tsx'
import styles from './Setup.module.css'
import type { Wait } from './use-wait.ts'

export function CallPlayer({ wait }: { wait: Wait }) {
  const { offer } = useChoice()
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const [person, setPerson] = useState<Person | null>(null)
  const [sent, setSent] = useState('')
  const isLive = offer.pace !== 'correspondence'
  const call = async ({ id, name }: Person) => {
    const body = gameBody({ ...offer, isNear: false }, rank)
    const isMade = await wait.start(`Зовём ${name}`, () => makeOffer(id, body, isLive))
    if (isMade && !isLive) setSent(`Вызов отправлен: ${name}`)
  }
  const choose = (next: Person | null) => {
    setPerson(next)
    setSent('')
  }
  return (
    <Panel
      label="Вызов по нику"
      title="Позвать игрока"
      about="Вызов увидит только он"
      wait={wait}
      buttons={
        <>
          {sent && <NoteBox small>{sent}</NoteBox>}
          <Button
            variant="primary"
            wide
            disabled={!person || isOffline || wait.isBusy}
            onClick={() => person && void call(person)}
          >
            {person ? `Позвать ${person.name}` : 'Сначала найдите игрока'}
          </Button>
        </>
      }
    >
      {person ? (
        <div className={styles['person']}>
          <Photo src={person.icon} name={person.name} />
          <span>
            <b>{person.name}</b>
            <small>{rankText(person.rank)}</small>
          </span>
          <Button disabled={!!wait.waiting} onClick={() => choose(null)}>
            Другой
          </Button>
        </div>
      ) : (
        <Finder onFound={choose} />
      )}
      <OfferRows />
    </Panel>
  )
}

function Finder({ onFound }: { onFound(person: Person): void }) {
  const [name, setName] = useState('')
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const me = useOgs(({ user }) => user?.id)
  const find = async () => {
    if (!name.trim()) return field.current!.focus()
    setBusy(true)
    setFlaw('')
    try {
      const person = await lookUp(name.trim())
      if (person && person.id !== me) return onFound(person)
      setFlaw(person ? 'Это вы сами.' : 'Такого ника на OGS нет.')
    } catch (error) {
      setFlaw((error as Error).message)
    }
    setBusy(false)
  }
  return (
    <form
      className={styles['find']}
      onSubmit={(event) => {
        event.preventDefault()
        void find()
      }}
    >
      <TextInput
        ref={field}
        aria-label="Ник на OGS"
        placeholder="Ник на OGS"
        maxLength={100}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" disabled={isBusy}>
        Найти
      </Button>
      {flaw && <p role="alert">{flaw}</p>}
    </form>
  )
}
