// Партия на экране. Кусочки одни и те же везде, расставляет их SimStage.module.css.
import { useRef } from 'react'
import { useStore } from 'zustand'
import { Cheer, SceneHost } from '../../../table/index.ts'
import type { Match } from '../match.ts'
import { AimRow } from './AimRow.tsx'
import { ChatPane } from './ChatPane.tsx'
import { Drawer } from './Drawer.tsx'
import { Header } from './Header.tsx'
import { Keys, TalkKeys } from './Keys.tsx'
import { MatchPlates } from './MatchPlates.tsx'
import { BotMiddle, OnlineMiddle, TalkMiddle } from './Middle.tsx'
import panel from './Panel.module.css'
import type { SimScenario } from './scenarios.ts'
import { Settings, type SettingsProps } from './Settings.tsx'
import { allTerms, foeInfo, kindText, platesOf, shortTerms } from './sides.ts'
import styles from './SimStage.module.css'
import { useAim } from './use-aim.ts'
import { useBoardSlot, useRoom } from './use-board-slot.ts'
import { useClocks } from './use-clocks.ts'
import { useRequests } from './use-requests.ts'
import { type Chat, useSimChat } from './use-sim-chat.ts'

export type DrawerName = 'chat' | 'settings'

export interface SimGameProps {
  scenario: SimScenario
  settings: Omit<SettingsProps, 'terms'>
  /** Живёт дольше партии: в настройках меняют доску, и они остаются открытыми. */
  drawer: DrawerName | null
  onDrawer(name: DrawerName | null): void
}

interface TableProps extends SimGameProps {
  match: Match
  home: string
  onExit(): void
}

export function Table({ match, scenario, settings, drawer, onDrawer, home, onExit }: TableProps) {
  const { mode, options } = settings
  const card = useStore(match.state, (state) => state.card)
  const cheers = useStore(match.desk.state, (state) => state.cheers)
  const frame = useRef<HTMLDivElement>(null)
  const middle = useRef<HTMLDivElement>(null)
  useBoardSlot(frame)
  const room = useRoom(middle, !!card)
  const moves = card?.moves ?? match.game.log.length
  const foe = mode === 'bot' ? null : foeInfo(mode, scenario)
  const seesChat = (!!card && room !== 'line') || drawer === 'chat'
  const chat = useSimChat(foe && foe.name, seesChat, moves)
  const clocks = useClocks(mode, card?.turn ?? null)
  const requests = useRequests(match, card)
  const { aim, ...hands } = useAim(match, card, options)
  const openChat = () => onDrawer('chat')
  return (
    <div className={styles['stage']} data-stage>
      <div {...hands}>
        <SceneHost table={match.table} home={home} takesFocus />
      </div>
      <div ref={frame} className={styles['frame']}>
        <div className={styles['slot']} data-slot />
        <div className={styles['panel']}>
          <Header
            title={kindText(mode, moves)}
            terms={shortTerms(match, moves)}
            unread={chat.unread}
            onChat={foe && !(card && room === 'full') ? openChat : null}
            onSettings={() => onDrawer('settings')}
            onLeave={onExit}
          />
          <MatchPlates plates={platesOf(match, card, foe, clocks)} />
          <div ref={middle} className={panel['middle']} data-part data-talk={!card || undefined}>
            {!card ? (
              <TalkMiddle match={match} />
            ) : foe ? (
              <OnlineMiddle {...{ card, chat, room }} foe={foe.name} words={requests.words} />
            ) : (
              <BotMiddle {...{ card, match, room }} />
            )}
          </div>
          {card ? <Keys {...{ mode, match, card, requests }} /> : <TalkKeys match={match} />}
          {card && options.confirm && (
            <AimRow aim={aim} options={options} size={match.game.board.size} isAsked={card.resigning} />
          )}
        </div>
      </div>
      <Overlays {...{ match, settings, drawer, onDrawer, chat }} />
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}

/** Поверх стола: шторки и сообщение, которое пришло, пока переписки не видно. */
function Overlays(props: Pick<TableProps, 'match' | 'settings' | 'drawer' | 'onDrawer'> & { chat: Chat }) {
  const { match, settings, drawer, onDrawer, chat } = props
  const { mode } = settings
  const close = () => onDrawer(null)
  return (
    <>
      {chat.toast && (
        <button type="button" className={styles['toast']} role="alert" onClick={() => onDrawer('chat')}>
          <b>{chat.toast.author}</b>
          <span>{chat.toast.text}</span>
        </button>
      )}
      {drawer === 'settings' && (
        <Drawer title="Настройки" onClose={close}>
          <Settings {...settings} terms={allTerms(mode, match)} />
        </Drawer>
      )}
      {drawer === 'chat' && mode !== 'bot' && (
        <Drawer title={`Чат · ${match.foeName}`} onClose={close}>
          <ChatPane chat={chat} canWrite />
        </Drawer>
      )}
    </>
  )
}
