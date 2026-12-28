// Два листа стола: наверху соперник, внизу человек.
import { type PersonId, people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Bubble, Chips } from '@tropa/ui'
import { type CSSProperties, useRef } from 'react'
import { artUrl } from '../../model/index.ts'
import { ChatPane } from './ChatPane.tsx'
import styles from './Panel.module.css'
import { Plate } from './Plate.tsx'
import type { StageGame } from './types.ts'
import type { Chat } from './use-letters.ts'
import { type Layout, useRoom } from './use-room.ts'

interface FoeSideProps {
  game: StageGame
  layout: Layout
  /** null: писать некому. */
  chat: Chat | null
  onChat(): void
}
/** Соперник и то, что он говорит. На широком окне здесь же вся переписка или его лицо. */
export function FoeSide({ game, layout, chat, onChat }: FoeSideProps) {
  const { t } = useI18n()
  const { isWide, space } = layout
  const { foe, talk, person, said = '' } = game
  const line = said || (foe?.isActive ? t('Думает…') : t('Ждёт вашего хода.'))
  const isTight = space === 'tight'
  return (
    <>
      {foe && !talk?.hasFoe && (
        <Plate side={foe} noFace={isWide && !!person} words={isTight && !talk ? said : ''} />
      )}
      {talk ? (
        <div className={styles['talkRoom']}>
          {isWide && person && <Face who={person} />}
          <div className={styles['talk']} aria-live="polite">
            {talk.words}
          </div>
        </div>
      ) : (
        isWide && <Middle {...{ game, chat, line }} />
      )}
      {talk && isWide && chat && <Middle {...{ game, chat, line }} />}
      {!isWide && chat && (talk || !isTight) && <LastLetter chat={chat} onChat={onChat} />}
      {!isWide && !talk && !chat && person && !isTight && <p className={styles['line']}>{line}</p>}
    </>
  )
}

/** Последнее сообщение. Нажали: открылась вся переписка. */
function LastLetter({ chat, onChat }: { chat: Chat; onChat(): void }) {
  const { t } = useI18n()
  const last = chat.letters.at(-1)
  return (
    <button type="button" className={styles['line']} title={t('Открыть чат')} onClick={onChat}>
      <span>
        {last ? (
          <>
            {last.isMine && <b>{t('Вы')}: </b>}
            {last.text}
          </>
        ) : (
          t('Написать сопернику')
        )}
      </span>
    </button>
  )
}

/** Середина листа на широком окне: переписка, персонаж или условия партии. */
function Middle({ game, chat, line }: { game: StageGame; chat: Chat | null; line: string }) {
  const middle = useRef<HTMLDivElement>(null)
  const room = useRoom(middle, true)
  const { person, terms } = game
  if (!chat && !person)
    return (
      <div ref={middle} className={styles['terms']}>
        <Chips items={terms} />
      </div>
    )
  return (
    <div ref={middle} className={styles['middle']}>
      {chat && room !== 'line' && <ChatPane chat={chat} canWrite={room === 'full'} />}
      {!chat && person && (
        <>
          <Face who={person} />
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

interface MySideProps {
  game: StageGame
  layout: Layout
  /** Вопрос, ответ на просьбу или подсказка. Пусто: просто ход. */
  news: string
}
/** Человек и что от него ждут. */
export function MySide({ game, layout, news }: MySideProps) {
  const isTight = layout.space === 'tight'
  // «Ваш ход.» уже стоит строкой ниже: второй раз на дощечке не пишем.
  const isSaid = !isTight && !game.talk && !news && game.me?.isActive
  const me = game.me && (isSaid ? { ...game.me, state: '' } : game.me)
  return (
    <>
      {me && !game.talk?.hasFoe && <Plate side={me} words={isTight ? news : ''} />}
      {!isTight && !game.talk && (
        <p className={styles['status']} role="status">
          {news || game.status}
        </p>
      )}
    </>
  )
}
