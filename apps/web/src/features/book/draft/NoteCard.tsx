import { MiniBoard } from '@tropa/board'
import type { Diagram, Note } from '@tropa/content'
import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf } from '../../../model/index.ts'
import book from '../Book.module.css'
import { colorOf, giverOf } from '../notes/collected.ts'
import { framesOf } from '../player/frames.ts'
import { openDraft } from './draft-chapters.ts'
import { LIGHT_PAPER } from './Themed.tsx'
import styles from './NoteCard.module.css'

/** Карточка записки: рисунок или слова того, кто отдал, под ними название. */
export function NoteCard({ note, isFresh }: { note: Note; isFresh: boolean }) {
  const { t } = useI18n()
  const diagram = note.parts!.find((part) => typeof part !== 'string')
  return (
    <button
      type="button"
      className={styles['card']}
      data-tone="light"
      style={{ ...LIGHT_PAPER, '--c': colorOf(note) } as CSSProperties}
      data-note={note.id}
      onClick={() => openDraft(note)}
    >
      <span className={styles['top']}>
        {diagram ? <MiniBoard position={played(diagram)} size={96} /> : <q>{t(note.words ?? '')}</q>}
        {isFresh && <em>{t('Новая')}</em>}
      </span>
      <b>{t(note.title)}</b>
      <span className={styles['foot']}>
        <Portrait {...faceOf(giverOf(note))} />
        <span>{t(note.giver)}</span>
        {isFresh && <span className={book['hidden']}>{t('Ещё не прочитана')}</span>}
      </span>
    </button>
  )
}

/** Рисунок после всех ходов: многие начинаются с пустой доски. */
function played(diagram: Diagram): Diagram {
  const stones = [...framesOf(diagram).at(-1)!.stones]
  const of = (color: Color) => stones.filter(([, own]) => own === color).map(([point]) => point)
  return { ...diagram, black: of('B'), white: of('W') }
}
