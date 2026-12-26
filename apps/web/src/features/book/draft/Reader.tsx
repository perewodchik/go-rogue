// Записка как верхний лист стопки: следующая лежит под ней и выглядывает справа.
import type { Diagram, Note } from '@tropa/content'
import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import { type CSSProperties, useEffect, useState } from 'react'
import { artUrl, faceOf, getSaved, markRead } from '../../../model/index.ts'
import book from '../Book.module.css'
import { collected, colorOf, giverOf } from '../notes/collected.ts'
import { Source } from '../notes/Source.tsx'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import { type DraftPlace, openDraft } from './draft-chapters.ts'
import styles from './Reader.module.css'
import { type Leaf, useLeafing } from './leafing.ts'
import { LIGHT_PAPER, Themed } from './Themed.tsx'

export function Reader({ chapter, note }: DraftPlace) {
  const { t } = useI18n()
  // Чужую записку из режима «Все готовые» прочитанной не считаем: в прогрессе её ещё нет.
  useEffect(() => {
    if (collected(getSaved()).includes(note)) markRead(note.id)
  }, [note])
  const at = chapter.have.indexOf(note)
  const [before, after] = [chapter.have[at - 1], chapter.have[at + 1]]
  const { stack, turn, hand } = useLeafing({
    id: note.id,
    next: after && (() => openDraft(after)),
    back: before && (() => openDraft(before)),
  })
  // Ключ у листа свой: сосед поднимается наверх тем же самым листом, и доска на нём не мигает.
  const sheets = [
    { sheet: before, place: 'before' },
    { sheet: note, place: 'upper' },
    { sheet: after, place: 'under' },
  ]
  return (
    <Themed district={chapter.district} className={styles['room']}>
      <div className={styles['bar']}>
        <button type="button" className={book['back']} onClick={() => openDraft()}>
          <Icon name="stepBack" />
          <span>{t('Все записки')}</span>
        </button>
        <p>
          <b>{t(chapter.name)}</b> {t('{k} из {n}', { k: at + 1, n: chapter.have.length })}
        </p>
      </div>
      <div className={styles['stack']}>
        <div ref={stack} className={styles['sheets']} data-tone="light" style={LIGHT_PAPER} {...hand}>
          {chapter.have[at + 2] && <div className={styles['deep']} />}
          {sheets.map(
            ({ sheet, place }) =>
              sheet && (
                <div
                  key={sheet.id}
                  className={styles[place]}
                  {...{ [`data-${place}`]: true }}
                  {...(place !== 'upper' && { inert: true, 'aria-hidden': true })}
                >
                  <NoteSheet note={sheet} isIdle={place !== 'upper'} />
                </div>
              ),
          )}
        </div>
        <nav aria-label={t('Записки')}>
          <Neighbour note={before} leaf="back" onTurn={turn} />
          <Neighbour note={after} leaf="next" onTurn={turn} />
        </nav>
      </div>
    </Themed>
  )
}

/** isIdle: лист лежит рядом с верхним, его пока не читают. */
function NoteSheet({ note, isIdle }: { note: Note; isIdle: boolean }) {
  const desk = useDesk(note, isIdle)
  return (
    <article className={styles['sheet']} style={{ '--c': colorOf(note) } as CSSProperties}>
      <div className={styles['side']}>
        {desk.shown ? <Table {...desk} shown={desk.shown} /> : <Giver note={note} />}
      </div>
      <NoteBody note={note} desk={desk} />
    </article>
  )
}

/** Доска записки: какой рисунок на ней стоит. Записка без рисунков обходится без доски. */
function useDesk(note: Note, isIdle: boolean) {
  const [diagrams] = useState(() => note.parts!.filter((part) => typeof part !== 'string'))
  const [player] = useState(() => new MovePlayer(diagrams[0]))
  const [shown, setShown] = useState(diagrams[0])
  useEffect(() => () => player.stop(), [player, isIdle])
  const show = (diagram: Diagram) => {
    setShown(diagram)
    player.show(diagram)
  }
  useMoveKeys(
    () => (shown && !isIdle ? player : null),
    (by) => {
      const next = !isIdle && shown && diagrams[diagrams.indexOf(shown) + by]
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

interface NeighbourProps {
  note: Note | undefined
  leaf: Leaf
  onTurn(leaf: Leaf): void
}
/** Край соседнего листа: нажали, и стопку перелистнули. На телефоне это кнопки внизу экрана. */
function Neighbour({ note, leaf, onTurn }: NeighbourProps) {
  const { t } = useI18n()
  if (!note) return null
  return (
    <button type="button" className={cx(styles['neighbour'], styles[leaf])} onClick={() => onTurn(leaf)}>
      <Icon name={leaf === 'next' ? 'stepForward' : 'stepBack'} />
      <b>{t(note.title)}</b>
    </button>
  )
}
