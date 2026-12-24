// Записка, снятая с верёвки. Слева то, на что смотрят, справа то, что читают.
import type { Diagram, Note } from '@tropa/content'
import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { artUrl, faceOf, getSaved, markRead } from '../../../model/index.ts'
import { BackLink } from '../BackLink.tsx'
import { collected, colorOf, giverOf } from '../notes/collected.ts'
import { Source } from '../notes/Source.tsx'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import { type DraftPlace, toDraft } from './draft-chapters.ts'
import styles from './Reader.module.css'
import { Themed } from './Themed.tsx'

export function Reader({ chapter, note }: DraftPlace) {
  const { t } = useI18n()
  const place = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    place.current!.closest('main')!.scrollTop = 0
  }, [])
  // Чужую записку из режима «Все готовые» прочитанной не считаем: в прогрессе её ещё нет.
  useEffect(() => {
    if (collected(getSaved()).includes(note)) markRead(note.id)
  }, [note])
  const desk = useDesk(note)
  const at = chapter.have.indexOf(note)
  return (
    <div ref={place}>
      <Themed district={chapter.district} className={styles['room']}>
        <div className={styles['bar']}>
          <BackLink {...toDraft()}>{t('Все записки')}</BackLink>
          <p>
            <b>{t(chapter.name)}</b> {t('{k} из {n}', { k: at + 1, n: chapter.have.length })}
          </p>
        </div>
        <article className={styles['sheet']} style={{ '--c': colorOf(note) } as CSSProperties}>
          <div className={styles['side']}>
            {desk.shown ? <Table {...desk} shown={desk.shown} /> : <Giver note={note} />}
          </div>
          <NoteBody note={note} desk={desk} />
        </article>
        <nav className={styles['near']} aria-label={t('Записки')}>
          <Neighbour note={chapter.have[at - 1]} />
          <Neighbour note={chapter.have[at + 1]} isNext />
        </nav>
      </Themed>
    </div>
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
      {shown && (
        <p className={styles['quote']}>
          <Portrait {...faceOf(giverOf(note))} />
          <span>{t(note.words ?? '')}</span>
        </p>
      )}
      <h1>{t(note.title)}</h1>
      <p className={styles['lead']}>{t(note.about)}</p>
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

/** Доски в записке нет: её рассказывает тот, кто отдал. */
function Giver({ note }: { note: Note }) {
  const { t } = useI18n()
  return (
    <div className={styles['giver']}>
      <p>{t(note.words ?? '')}</p>
      <img src={artUrl(giverOf(note))} alt="" />
    </div>
  )
}

function Neighbour({ note, isNext }: { note: Note | undefined; isNext?: boolean }) {
  const { t } = useI18n()
  if (!note) return null
  return (
    <a className={cx(styles['neighbour'], isNext && styles['next'])} {...toDraft(note)}>
      <Icon name={isNext ? 'stepForward' : 'stepBack'} />
      <Portrait {...faceOf(giverOf(note))} />
      <b>{t(note.title)}</b>
    </a>
  )
}
