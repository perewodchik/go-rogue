import { Act, GoButton, Sheet, useRoomAbove } from '../../table/index.ts'
import { Bubble, Button, cx, NoteBox } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import type { Match } from './match.ts'
import styles from './MatchSheet.module.css'
import { PlayCard } from './PlayCard.tsx'
import { RivalHead } from './RivalHead.tsx'

/** Лист партии: соперник сверху, под ним ход игры или разговор после неё. isOver: лист над доской. */
export function MatchSheet({ match, isOver }: { match: Match; isOver: boolean }) {
  const { card, under, parting } = useStore(match.state)
  const content = useStore(match.desk.state, (state) => state.content)
  const sheet = useRef<HTMLElement>(null)
  useRoomAbove(sheet, isOver, card ? 'play' : content)
  useEffect(() => {
    if (match.state.getState().card) return
    sheet.current!.scrollTop = 0
    sheet.current!.querySelector<HTMLElement>('[data-main]')?.focus({ preventScroll: true })
  }, [match, content])
  return (
    <Sheet ref={sheet} className={cx(styles['duel'], isOver && styles['over'])}>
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
  const content = useStore(desk.state, (state) => state.content)
  const { title, body, note, act, stone, foot, go, onward, alt } = content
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
          {go && <GoButton go={go} onward={onward} choose={desk.choose} />}
        </div>
      )}
    </>
  )
}
