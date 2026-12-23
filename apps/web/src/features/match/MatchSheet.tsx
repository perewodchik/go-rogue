import { Act, Sheet } from '../../table/index.ts'
import { Bubble, Button, NoteBox } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import type { Match } from './match.ts'
import styles from './MatchSheet.module.css'
import { PlayCard } from './PlayCard.tsx'
import { RivalHead } from './RivalHead.tsx'

/** Лист партии: соперник сверху, под ним ход игры или разговор после неё. */
export function MatchSheet({ match }: { match: Match }) {
  const { card, under, parting } = useStore(match.state)
  const content = useStore(match.desk.state, (state) => state.content)
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    if (match.state.getState().card) return
    sheet.current!.scrollTop = 0
    sheet.current!.querySelector<HTMLElement>('[data-main]')?.focus({ preventScroll: true })
  }, [match, content])
  return (
    <Sheet ref={sheet} className={styles['duel']}>
      <RivalHead rival={match.rival} under={under} />
      {/* Новая надпись это новый лист: нажатая кнопка отдаёт фокус доске. */}
      {card ? (
        <PlayCard key={card.count} card={card} match={match} />
      ) : (
        <Talk match={match} parting={parting} />
      )}
    </Sheet>
  )
}

function Talk({ match: { desk }, parting }: { match: Match; parting: string }) {
  const { title, body, note, act, stone, foot, go, alt } = useStore(desk.state, (state) => state.content)
  return (
    <>
      {parting && <Bubble className={`${styles['bubble']} ${styles['parting']}`}>{parting}</Bubble>}
      <div className={styles['say']}>
        {title && <h2>{title}</h2>}
        {body && <p>{body}</p>}
        {note && <NoteBox>{note}</NoteBox>}
      </div>
      {act && <Act stone={stone}>{act}</Act>}
      {foot?.(desk.choose)}
      {(go || alt) && (
        <div className={styles['end']}>
          {alt && <Button onClick={() => desk.choose('alt')}>{alt}</Button>}
          {go && (
            <Button variant="primary" wide onClick={() => desk.choose('go')} data-main>
              {go}
            </Button>
          )}
        </div>
      )}
    </>
  )
}
