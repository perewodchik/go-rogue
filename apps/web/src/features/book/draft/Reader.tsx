// Экран одной записки: чистый белый лист без стопки под ним.
// С доской — две колонки (доска и текст); без доски — одна читабельная колонка с компактной цитатой.
import { MiniBoard } from '@tropa/board'
import type { Diagram, Note } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { faceOf, getSaved, markRead, setBookmark } from '../../../model/index.ts'
import book from '../Book.module.css'
import { collected, colorOf, giverOf } from '../notes/collected.ts'
import { Source } from '../notes/Source.tsx'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import { type DraftPlace, openBookNote } from './draft-chapters.ts'
import styles from './Reader.module.css'
import { LIGHT_PAPER } from './Themed.tsx'

export function Reader({
  chapter,
  note,
  onOpen = openBookNote,
}: DraftPlace & { onOpen?: (note?: Note) => void }) {
  const { t } = useI18n()
  const room = useRef<HTMLDivElement>(null)
  // Чужую записку из режима «Все готовые» прочитанной не считаем: в прогрессе её ещё нет.
  useEffect(() => {
    if (collected(getSaved()).includes(note)) {
      setBookmark({ last: 'notes', note: note.id })
      markRead(note.id)
    }
  }, [note])
  useEffect(() => {
    const page = room.current?.closest('main')
    if (page) page.scrollTop = 0
  }, [note.id])
  const at = chapter.have.indexOf(note)
  const [before, after] = [chapter.have[at - 1], chapter.have[at + 1]]
  const hasBoard = note.parts!.some((part) => typeof part !== 'string')
  return (
    <div ref={room} className={cx(styles['frame'], !hasBoard && styles['narrow'])}>
      <div className={styles['bar']}>
        <button type="button" className={book['back']} onClick={() => onOpen()}>
          <Icon name="stepBack" />
          <span>{t('Все записки')}</span>
        </button>
        <p>
          <b>{t(chapter.name)}</b> <span>{t('{k} из {n}', { k: at + 1, n: chapter.have.length })}</span>
        </p>
      </div>
      <NoteSheet key={note.id} note={note} />
      {(before || after) && (
        <nav className={styles['nav']} aria-label={t('Записки')}>
          <Neighbour note={before} kind="back" onOpen={onOpen} />
          <Neighbour note={after} kind="next" onOpen={onOpen} />
        </nav>
      )}
    </div>
  )
}

function NoteSheet({ note }: { note: Note }) {
  const desk = useDesk(note)
  return (
    <article
      className={cx(styles['sheet'], desk.shown ? styles['wide'] : styles['plain'])}
      data-tone="light"
      style={{ ...LIGHT_PAPER, '--c': colorOf(note) } as CSSProperties}
    >
      {desk.shown && (
        <div className={styles['side']}>
          <Table {...desk} shown={desk.shown} />
        </div>
      )}
      <NoteBody note={note} desk={desk} />
    </article>
  )
}

/** Доска записки: какой рисунок на ней стоит. Записка без рисунков обходится без доски. */
function useDesk(note: Note) {
  const [diagrams] = useState(() => note.parts!.filter((part) => typeof part !== 'string'))
  const [player] = useState(() => new MovePlayer(diagrams[0]))
  const [shown, setShown] = useState(diagrams[0])
  useEffect(() => () => player.stop(), [player])
  const show = (diagram: Diagram) => {
    setShown(diagram)
    player.show(diagram)
  }
  useMoveKeys(
    () => (shown ? player : null),
    (by) => {
      const next = shown && diagrams[diagrams.indexOf(shown) + by]
      if (next) show(next)
    },
  )
  return { diagrams, player, shown, show }
}
type Desk = ReturnType<typeof useDesk>

function Table({ diagrams, player, shown }: Desk & { shown: Diagram }) {
  const { t } = useI18n()
  return (
    <div className={styles['table']}>
      <DiagramBoard player={player} diagram={shown} />
      <p>{t(shown.text)}</p>
      {diagrams.some(({ moves }) => moves.length) && <PlayerBar player={player} place="side" />}
    </div>
  )
}

function NoteBody({ note, desk: { diagrams, shown, show } }: { note: Note; desk: Desk }) {
  const { t } = useI18n()
  return (
    <div className={styles['text']}>
      <header className={styles['head']}>
        <h1>{t(note.title)}</h1>
        <p className={styles['lead']}>{t(note.about)}</p>
      </header>
      {note.words && (
        <blockquote className={styles['quote']}>
          <Portrait {...faceOf(giverOf(note))} />
          <div>
            <b>{t(note.giver)}</b>
            <p>{t(note.words)}</p>
          </div>
        </blockquote>
      )}
      <div className={styles['body']}>
        {note.parts!.map((part, i) =>
          typeof part === 'string' ? (
            <p key={i}>{t(part)}</p>
          ) : (
            diagrams.length > 1 && (
              <FigureButton key={i} diagram={part} isShown={part === shown} onShow={() => show(part)} />
            )
          ),
        )}
      </div>
      <Source page={note.page} />
    </div>
  )
}

/** Рисунков несколько: строка в тексте ставит на доску свой. */
function FigureButton(props: { diagram: Diagram; isShown: boolean; onShow(): void }) {
  const { diagram, isShown, onShow } = props
  const { t } = useI18n()
  return (
    <button type="button" className={styles['figure']} aria-pressed={isShown} onClick={onShow}>
      <MiniBoard position={diagram} size={56} />
      <span>{t(diagram.text)}</span>
    </button>
  )
}

function Neighbour(props: { note: Note | undefined; kind: 'back' | 'next'; onOpen(note: Note): void }) {
  const { note, kind, onOpen } = props
  const { t } = useI18n()
  if (!note) return null
  const words = t(note.title).split(' ')
  return (
    <button type="button" className={cx(styles['neighbour'], styles[kind])} onClick={() => onOpen(note)}>
      <Icon name={kind === 'next' ? 'stepForward' : 'stepBack'} />
      <b>
        {words.map((word, i) => (
          <span key={i}>
            {word}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </b>
    </button>
  )
}
