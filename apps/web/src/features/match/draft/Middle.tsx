// Середина листа: что происходит, а если есть место, то и переписка или лицо соперника.
import { type PersonId, people } from '@tropa/content'
import { Act, PlayersStatus } from '../../../table/index.ts'
import { Bubble, cx, NoteBox } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { useStore } from 'zustand'
import { artUrl } from '../../../model/index.ts'
import type { Match, PlayCard } from '../match.ts'
import { ChatPane } from './ChatPane.tsx'
import styles from './Panel.module.css'
import type { Room } from './use-board-slot.ts'
import type { Chat } from './use-sim-chat.ts'

function turnText(card: PlayCard, foe: string): string {
  if (card.resigning) return 'Сдаться? Партия запишется как поражение.'
  if (card.tip) return card.tip
  if (card.busy || card.turn === null) return `${foe} думает…`
  return card.moves ? `Ход ${card.moves + 1}. Ваша очередь.` : 'Поставьте камень на любое пересечение.'
}

/** Партия с человеком. Реплики персонажа, который за него ходит, сюда не попадают. */
export function OnlineMiddle(props: { card: PlayCard; foe: string; words: string; chat: Chat; room: Room }) {
  const { card, foe, words, chat, room } = props
  return (
    <>
      <PlayersStatus role="status" className={styles['status']}>
        {(!card.resigning && words) || turnText(card, foe)}
      </PlayersStatus>
      {room !== 'line' && <ChatPane chat={chat} canWrite={room === 'full'} />}
    </>
  )
}

/** Партия с персонажем: лицо, если помещается, и его слова. */
export function BotMiddle({ card, match, room }: { card: PlayCard; match: Match; room: Room }) {
  const { resigning, tip, say } = card
  const tone = resigning || tip ? 'tip' : say ? 'say' : 'idle'
  return (
    <>
      {room !== 'line' && <Face who={match.rival} />}
      <Bubble tone={tone} className={cx(styles['status'], room !== 'line' && styles['said'])}>
        {(!resigning && !tip && say) || turnText(card, match.foeName)}
      </Bubble>
    </>
  )
}
const Face = ({ who }: { who: PersonId }) => (
  <div className={styles['face']} style={{ '--c': people[who].color } as CSSProperties}>
    <img src={artUrl(who)} alt="" />
  </div>
)

/** Подсчёт, итог и разбор: то, что пишет сценарий. */
export function TalkMiddle({ match }: { match: Match }) {
  const { title, body, note, act, stone, foot } = useStore(match.desk.state, (state) => state.content)
  const under = useStore(match.state, (state) => state.under)
  return (
    <>
      {!match.game.terms.foeName && <Face who={match.rival} />}
      <div className={styles['talk']} aria-live="polite">
        {title && <h2>{title}</h2>}
        {match.ending && under[0] && <p className={styles['sum']}>{under.join(' · ')}</p>}
        {body && <p>{body}</p>}
        {note && <NoteBox small>{note}</NoteBox>}
        {act && <Act stone={stone}>{act}</Act>}
        {foot?.(match.desk.choose)}
      </div>
    </>
  )
}
