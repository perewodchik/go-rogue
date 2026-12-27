// Партия на экране. Кусочки одни и те же везде, расставляет их SimStage.module.css.
import { otherColor } from '@tropa/go'
import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { useSettings } from '../../../model/index.ts'
import { Cheer, SceneHost } from '../../../table/index.ts'
import type { Match, PlayCard } from '../match.ts'
import { actionsOf } from './actions.ts'
import { AimRow } from './AimRow.tsx'
import { ChatPane } from './ChatPane.tsx'
import { Drawer } from './Drawer.tsx'
import { Header } from './Header.tsx'
import { Ask, Keys, TalkKeys } from './Keys.tsx'
import { Menu } from './Menu.tsx'
import type { SimMode, SimScenario } from './scenarios.ts'
import { Settings, type SettingsProps } from './Settings.tsx'
import { allTerms, foeInfo, kindText, type PlateData, plateOf, shortTerms } from './sides.ts'
import { FoeSide, MySide } from './Sides.tsx'
import styles from './SimStage.module.css'
import { stonePaint } from './stone-paint.ts'
import { type Aim, useAim } from './use-aim.ts'
import { useBoardSlot } from './use-board-slot.ts'
import { useClocks, useHurry } from './use-clocks.ts'
import { useRequests } from './use-requests.ts'
import { type Layout, useLayout } from './use-room.ts'
import { type Chat, useSimChat } from './use-sim-chat.ts'

export type DrawerName = 'chat' | 'settings'

export interface SimGameProps {
  scenario: SimScenario
  settings: SettingsProps
  /** Живёт дольше партии: в настройках меняют доску, и они остаются открытыми. */
  drawer: DrawerName | null
  onDrawer(name: DrawerName | null): void
}

interface TableProps extends SimGameProps {
  match: Match
  home: string
  onExit(): void
}

/** Пас с подтверждением: спросили, но ещё не спасовали. Походили или сдаются: вопрос снят. */
function usePass(match: Match, card: PlayCard | null, needsAsk: boolean) {
  const [isAsking, setAsking] = useState(false)
  const { moves, resigning } = card ?? {}
  useEffect(() => setAsking(false), [moves, resigning])
  const pass = () => {
    setAsking(false)
    match.press('pass')
  }
  return { isAsking, pass, ask: () => (needsAsk ? setAsking(true) : pass()), stay: () => setAsking(false) }
}

export function Table({ match, scenario, settings, drawer, onDrawer, home, onExit }: TableProps) {
  const { mode, options } = settings
  const { me, log } = match.game
  const card = useStore(match.state, (state) => state.card)
  const cheers = useStore(match.desk.state, (state) => state.cheers)
  const frame = useRef<HTMLDivElement>(null)
  useBoardSlot(frame)
  const layout = useLayout()
  const moves = card?.moves ?? log.length
  const foe = mode === 'bot' ? null : foeInfo(mode, scenario)
  const seesChat = (!!card && (layout.isWide || layout.space !== 'tight')) || drawer === 'chat'
  const chat = useSimChat(foe && foe.name, { isSeen: seesChat, hears: options.letters }, moves)
  const clocks = useClocks(mode, card?.turn ?? null)
  useHurry(clocks?.[me] ?? null, options.hurry && card?.turn === me)
  const pass = usePass(match, card, options.confirm)
  const isHeld = pass.isAsking || !!card?.resigning
  const { aim, ...hands } = useAim(match, card, { options, isHeld })
  const plates = { match, card, foe, clocks }
  const openChat = () => onDrawer('chat')
  return (
    <div
      className={styles['stage']}
      data-stage
      data-space={layout.space}
      style={stonePaint(useSettings().stones)}
    >
      <div {...hands}>
        <SceneHost table={match.table} home={home} takesFocus />
      </div>
      <div ref={frame} className={styles['frame']}>
        <div className={styles['slot']} data-slot />
        <div className={styles['panel']}>
          <div className={styles['top']} data-part>
            <Theirs
              {...{ match, card, layout, mode, onExit, onDrawer }}
              plate={plateOf(otherColor(me), plates)}
              chat={foe && chat}
            />
          </div>
          <div className={styles['bottom']} data-part>
            {card ? (
              <Mine
                {...{ match, card, settings, aim, pass, layout }}
                plate={plateOf(me, plates)}
                chat={foe && !(layout.isWide && layout.space !== 'tight') ? chat : null}
                onChat={openChat}
              />
            ) : (
              <TalkKeys match={match} />
            )}
          </div>
        </div>
      </div>
      <Overlays {...{ match, settings, drawer, onDrawer, chat }} />
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}

interface TheirsProps extends Pick<TableProps, 'match' | 'onExit' | 'onDrawer'> {
  card: PlayCard | null
  mode: SimMode
  layout: Layout
  plate: PlateData
  chat: Chat | null
}
/** Верхний лист: шапка и соперник. */
function Theirs({ mode, onExit, onDrawer, ...foeSide }: TheirsProps) {
  const { match, card } = foeSide
  const moves = card?.moves ?? match.game.log.length
  return (
    <>
      <Header
        title={kindText(mode, moves)}
        terms={shortTerms(match, moves)}
        onSettings={() => onDrawer('settings')}
        onLeave={onExit}
      />
      <FoeSide {...foeSide} onChat={() => onDrawer('chat')} />
    </>
  )
}

interface MineProps extends Pick<TableProps, 'match' | 'settings'> {
  card: PlayCard
  aim: Aim
  pass: ReturnType<typeof usePass>
  layout: Layout
  plate: PlateData
  chat: Chat | null
  onChat(): void
}
/** Нижний лист: человек, что от него ждут, и ряд кнопок. */
function Mine({ match, card, settings, aim, pass, layout, plate, chat, onChat }: MineProps) {
  const { mode, options } = settings
  const [isMenuOpen, setMenuOpen] = useState(false)
  const requests = useRequests(match, card)
  const actions = actionsOf({
    ...{ mode, match, card, requests },
    chat: chat && { unread: chat.unread, open: onChat },
    onPass: pass.ask,
  })
  // «Продолжаем с хода 15» написано и в шапке: место нужнее имени.
  const [greeting] = useState(card.tip)
  const tip = card.tip === greeting ? '' : card.tip
  const news = card.resigning
    ? 'Сдаться? Партия запишется как поражение.'
    : pass.isAsking
      ? 'Пропустить ход?'
      : requests.words || tip
  return (
    <>
      <MySide {...{ plate, layout, news }} />
      {card.resigning ? (
        <Ask yes="Сдаться" onYes={() => match.press('flag')} onNo={() => match.press('stay')} />
      ) : pass.isAsking ? (
        <Ask yes="Пас" onYes={pass.pass} onNo={pass.stay} />
      ) : options.confirm && aim.point ? (
        <AimRow aim={aim} hasArrows={options.arrows} size={match.game.board.size} />
      ) : (
        <Keys
          actions={actions.filter(({ place }) => place === 'row')}
          isMenuOpen={isMenuOpen}
          onMenu={() => setMenuOpen(!isMenuOpen)}
          menu={
            isMenuOpen && (
              <Menu
                actions={actions.filter(({ place }) => place === 'menu')}
                terms={allTerms(mode, match)}
                onClose={() => setMenuOpen(false)}
              />
            )
          }
        />
      )}
    </>
  )
}

/** Поверх стола: шторки и сообщение, которое пришло, пока переписки не видно. */
function Overlays(props: Pick<TableProps, 'match' | 'settings' | 'drawer' | 'onDrawer'> & { chat: Chat }) {
  const { match, settings, drawer, onDrawer, chat } = props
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
          <Settings {...settings} />
        </Drawer>
      )}
      {drawer === 'chat' && settings.mode !== 'bot' && (
        <Drawer title={`Чат · ${match.foeName}`} onClose={close}>
          <ChatPane chat={chat} canWrite />
        </Drawer>
      )}
    </>
  )
}
