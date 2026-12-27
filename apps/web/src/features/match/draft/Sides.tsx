// Два листа стола: наверху соперник, внизу человек и кнопки.
import { type PersonId, people } from '@tropa/content'
import { Bubble, NoteBox, Portrait } from '@tropa/ui'
import { type CSSProperties, useRef } from 'react'
import { useStore } from 'zustand'
import { artUrl, faceOf } from '../../../model/index.ts'
import { Act } from '../../../table/index.ts'
import type { Match, PlayCard } from '../match.ts'
import { ChatPane } from './ChatPane.tsx'
import { Plate } from './MatchPlates.tsx'
import styles from './Panel.module.css'
import type { PlateData } from './sides.ts'
import { type Layout, useRoom } from './use-room.ts'
import type { Chat } from './use-sim-chat.ts'

interface FoeSideProps {
  match: Match
  card: PlayCard | null
  plate: PlateData
  layout: Layout
  /** null: играем с персонажем, переписки нет. */
  chat: Chat | null
  onChat(): void
}
/** Соперник и то, что он говорит. На широком окне здесь же вся переписка или его лицо. */
export function FoeSide({ match, card, plate, layout, chat, onChat }: FoeSideProps) {
  const { isWide, space } = layout
  const face = !chat && !isWide && <Portrait {...faceOf(match.rival)} />
  const said = card?.say || ''
  if (!card)
    return (
      <>
        {isWide && <Plate plate={plate} />}
        <Talk match={match} hasFace={!chat && isWide} />
      </>
    )
  const line = said || (plate.active ? 'Думает…' : 'Ждёт вашего хода.')
  return (
    <>
      <Plate plate={plate} face={face} words={space === 'tight' && !chat ? said : ''} />
      {isWide ? (
        <WideMiddle {...{ match, chat, line }} />
      ) : (
        space !== 'tight' &&
        (chat ? <LastLetter chat={chat} onChat={onChat} /> : <p className={styles['line']}>{line}</p>)
      )}
    </>
  )
}

/** Последнее сообщение. Нажали: открылась вся переписка. */
function LastLetter({ chat, onChat }: { chat: Chat; onChat(): void }) {
  const last = chat.messages.at(-1)
  return (
    <button type="button" className={styles['line']} title="Открыть чат" onClick={onChat}>
      <span>
        {last ? (
          <>
            {last.from === 'me' && <b>Вы: </b>}
            {last.text}
          </>
        ) : (
          'Написать сопернику'
        )}
      </span>
    </button>
  )
}

function WideMiddle({ match, chat, line }: { match: Match; chat: Chat | null; line: string }) {
  const middle = useRef<HTMLDivElement>(null)
  const room = useRoom(middle, true)
  return (
    <div ref={middle} className={styles['middle']}>
      {chat ? (
        room !== 'line' && <ChatPane chat={chat} canWrite={room === 'full'} />
      ) : (
        <>
          <Face who={match.rival} />
          <Bubble tone="say" className={styles['said']}>
            {line}
          </Bubble>
        </>
      )}
    </div>
  )
}
const Face = ({ who }: { who: PersonId }) => (
  <div className={styles['face']} style={{ '--c': people[who].color } as CSSProperties}>
    <img src={artUrl(who)} alt="" />
  </div>
)

/** Подсчёт, итог и разбор: то, что пишет сценарий. */
function Talk({ match, hasFace }: { match: Match; hasFace: boolean }) {
  const { title, body, note, act, stone, foot } = useStore(match.desk.state, (state) => state.content)
  const under = useStore(match.state, (state) => state.under)
  return (
    <div className={styles['talkRoom']}>
      {hasFace && <Face who={match.rival} />}
      <div className={styles['talk']} aria-live="polite">
        {title && <h2>{title}</h2>}
        {match.ending && under[0] && <p className={styles['sum']}>{under.join(' · ')}</p>}
        {body && <p>{body}</p>}
        {note && <NoteBox small>{note}</NoteBox>}
        {act && <Act stone={stone}>{act}</Act>}
        {foot?.(match.desk.choose)}
      </div>
    </div>
  )
}

interface MySideProps {
  plate: PlateData
  layout: Layout
  /** Вопрос, ответ на просьбу или подсказка. Пусто: просто ход. */
  news: string
}
/** Человек и что от него ждут. */
export function MySide({ plate, layout, news }: MySideProps) {
  const isTight = layout.space === 'tight'
  const usual = plate.active ? 'Ваш ход.' : 'Ход соперника.'
  return (
    <>
      <Plate plate={plate} words={isTight ? news : ''} />
      {!isTight && (
        <p className={styles['status']} role="status">
          {news || usual}
        </p>
      )}
    </>
  )
}
