// Партия на экране. Кусочки одни и те же везде, расставляет их Stage.module.css.
import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { useSettings } from '../../model/index.ts'
import { useEscape } from '../../nav/index.ts'
import { Cheer } from '../Cheer.tsx'
import { sitAt } from '../current.ts'
import type { Desk } from '../desk.ts'
import { SceneHost } from '../SceneHost.tsx'
import { followStudy } from '../study/study.ts'
import { AimRow } from './AimRow.tsx'
import { ChatPane } from './ChatPane.tsx'
import { Drawer } from './Drawer.tsx'
import { Header } from './Header.tsx'
import { Ask, Keys } from './Keys.tsx'
import { useStageLook } from './look.ts'
import { Menu } from './Menu.tsx'
import { useStageOptions } from './options.ts'
import { Settings, type SettingsProps, type SettingsTab } from './Settings.tsx'
import { FoeSide, MySide } from './Sides.tsx'
import styles from './Stage.module.css'
import type { StageAction, StageGame } from './types.ts'
import { type Aim, useAim } from './use-aim.ts'
import { useBoardSlot } from './use-board-slot.ts'
import { useHurry } from './use-hurry.ts'
import { type Chat, useLetters } from './use-letters.ts'
import { type Layout, useLayout } from './use-room.ts'
import { useStagePaint } from './use-stage-paint.ts'

/** Что открыто поверх стола. */
export interface StageView {
  drawer: 'chat' | 'settings' | null
  tab: SettingsTab
}
export interface StageProps {
  desk: Desk
  /** Чьи стол и цвета, если человек не выбрал свои. */
  district: Pick<District, 'id' | 'scene'>
  game: StageGame
  onLeave(): void
  /** Соперник живой, даже если переписки с ним нет. */
  isOnline?: boolean
  extra?: SettingsProps['extra']
  /** Состояние шторки, если оно живёт дольше партии. */
  view?: readonly [StageView, (next: StageView) => void]
}

/** Пас с подтверждением: спросили, но ещё не спасовали. Походили или сдаются: вопрос снят. */
function useQuestion({ moves, ask, actions }: StageGame, isOn: boolean) {
  const [id, setId] = useState<string | null>(null)
  const isTaken = !!ask
  useEffect(() => setId(null), [moves, isTaken])
  const asked = actions.find((action) => action.id === id && !action.disabled)
  const press = (action: StageAction) => () => (isOn && action.question ? setId(action.id) : action.press())
  return { asked, press, drop: () => setId(null) }
}
type Question = ReturnType<typeof useQuestion>

/** Сели за стол: о нём знают замечания и разбор, а земля закрашена, если этого хотят. */
function useSeat(desk: Desk, study: StageGame['study']): void {
  const { land } = useSettings()
  useEffect(() => desk.table.setLandShown(land), [desk, land])
  useEffect(() => sitAt(desk), [desk])
  useEffect(() => {
    if (study) followStudy(study)
  }, [study])
}

export function Stage({ desk, district, game, onLeave, isOnline = false, extra, ...rest }: StageProps) {
  const options = useStageOptions()
  const own = useState<StageView>({ drawer: null, tab: 'game' })
  const [view, setView] = rest.view ?? own
  const cheers = useStore(desk.state, (state) => state.cheers)
  const frame = useRef<HTMLDivElement>(null)
  useBoardSlot(frame)
  const layout = useLayout()
  useStagePaint(district, layout)
  useSeat(desk, game.study)
  const showsChat = layout.isWide ? layout.space !== 'tight' && !game.talk : layout.space !== 'tight'
  const chat = useLetters(game.chat, {
    isSeen: showsChat || view.drawer === 'chat',
    hears: options.letters,
  })
  useHurry(game.me, options.hurry && isOnline)
  const question = useQuestion(game, options.confirm)
  const { aim, ...hands } = useAim(desk.table, {
    game,
    isOn: options.confirm,
    isHeld: !!game.ask || !!question.asked,
  })
  const leave = () => {
    desk.leave()
    onLeave()
  }
  useEscape(leave)
  const openChat = () => setView({ ...view, drawer: 'chat' })
  const isShort = layout.isWide && !game.chat && !game.person
  return (
    <div className={styles['stage']} data-stage data-space={layout.space} {...useStageLook()}>
      <div {...hands}>
        <SceneHost table={desk.table} home={district.scene} takesFocus />
      </div>
      <div ref={frame} className={styles['frame']}>
        <div className={styles['slot']} data-slot />
        <aside className={styles['panel']} data-short={isShort || undefined}>
          <div className={styles['top']} data-part>
            <Header
              title={game.title}
              brief={game.brief}
              study={game.study}
              onSettings={() => setView({ ...view, drawer: 'settings' })}
              onLeave={leave}
            />
            <FoeSide {...{ game, layout, chat }} onChat={openChat} />
          </div>
          <Mine
            {...{ game, aim, question, layout }}
            chat={layout.isWide && layout.space !== 'tight' ? null : chat}
            size={desk.table.board.size}
            onChat={openChat}
          />
        </aside>
      </div>
      <Overlays {...{ game, view, setView, chat, isOnline, extra }} />
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}

interface MineProps {
  game: StageGame
  aim: Aim
  question: Question
  layout: Layout
  /** null: переписка и так на виду или писать некому. */
  chat: Chat | null
  size: number
  onChat(): void
}
/** Нижний лист: человек, что от него ждут, и ряд кнопок. */
function Mine({ game, aim, question, layout, chat, size, onChat }: MineProps) {
  const { t } = useI18n()
  const { ask, talk } = game
  const { confirm, arrows } = useStageOptions()
  const { asked } = question
  const part = useRef<HTMLDivElement>(null)
  const talkKey = talk?.key
  // Новый разговор: Enter нажимает главную кнопку, а не ставит камень.
  useEffect(() => {
    if (talkKey) part.current!.querySelector<HTMLElement>('[data-main]')?.focus({ preventScroll: true })
  }, [talkKey])
  const news = (!ask && asked?.question) || game.news
  return (
    <div ref={part} className={styles['bottom']} data-part>
      <MySide {...{ game, layout, news }} />
      {talk ? (
        talk.keys
      ) : ask ? (
        <Ask ask={ask} />
      ) : asked ? (
        <Ask
          ask={{
            yes: asked.label,
            no: t('Отмена'),
            onYes: () => (question.drop(), asked.press()),
            onNo: question.drop,
          }}
        />
      ) : confirm && aim.point ? (
        <AimRow aim={aim} hasArrows={arrows} size={size} />
      ) : (
        <PlayKeys {...{ game, question, chat, onChat }} />
      )}
    </div>
  )
}

type PlayKeysProps = Pick<MineProps, 'game' | 'question' | 'chat' | 'onChat'>
function PlayKeys({ game, question, chat, onChat }: PlayKeysProps) {
  const { t } = useI18n()
  const [isOpen, setOpen] = useState(false)
  const actions = game.actions.map((action) => ({ ...action, press: question.press(action) }))
  const talk: StageAction[] = chat
    ? [
        {
          ...{ id: 'chat', icon: 'chat', label: t('Чат'), about: t('Написать сопернику'), place: 'row' },
          badge: chat.unread,
          press: onChat,
        },
      ]
    : []
  return (
    <Keys
      actions={[...talk, ...actions.filter(({ place }) => place === 'row')]}
      isMenuOpen={isOpen}
      onMenu={() => setOpen(!isOpen)}
      menu={
        isOpen && (
          <Menu
            actions={actions.filter(({ place }) => place === 'menu')}
            terms={game.terms}
            onClose={() => setOpen(false)}
          />
        )
      }
    />
  )
}

interface OverlaysProps extends Pick<StageProps, 'game' | 'isOnline' | 'extra'> {
  view: StageView
  setView(next: StageView): void
  chat: Chat | null
}
/** Поверх стола: шторки и сообщение, которое пришло, пока переписки не видно. */
function Overlays({ game, view, setView, chat, isOnline = false, extra }: OverlaysProps) {
  const { t } = useI18n()
  const { drawer, tab } = view
  const close = () => setView({ ...view, drawer: null })
  return (
    <>
      {chat?.toast && (
        <button
          type="button"
          className={styles['toast']}
          role="alert"
          onClick={() => setView({ ...view, drawer: 'chat' })}
        >
          <b>{chat.toast.author}</b>
          <span>{chat.toast.text}</span>
        </button>
      )}
      {drawer === 'settings' && (
        <Drawer title={t('Настройки')} onClose={close}>
          <Settings {...{ tab, isOnline, extra }} onTab={(tab) => setView({ ...view, tab })} />
        </Drawer>
      )}
      {drawer === 'chat' && chat && (
        <Drawer title={`${t('Чат')} · ${game.foe?.name ?? ''}`} onClose={close}>
          <ChatPane chat={chat} canWrite />
        </Drawer>
      )}
    </>
  )
}
