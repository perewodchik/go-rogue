import { MiniBoard } from '@tropa/board'
import { type Diagram, type Note, personByName } from '@tropa/content'
import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { cx, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf } from '../../../model/index.ts'
import book from '../Book.module.css'
import { linkTo } from '../links.ts'
import { colorOf, giverOf } from '../notes/collected.ts'
import { remainingAt } from '../notes/remaining.ts'
import { framesOf } from '../player/frames.ts'
import { toDraft } from './draft-chapters.ts'
import styles from './NoteCard.module.css'

/** Карточка записки. Название сверху: снизу и справа её закрывают соседние. */
export function NoteCard({ note, isFresh }: { note: Note; isFresh: boolean }) {
  const { t } = useI18n()
  const diagram = note.parts!.find((part) => typeof part !== 'string')
  return (
    <a
      className={cx(styles['sheet'], styles['card'])}
      style={{ '--c': colorOf(note) } as CSSProperties}
      data-note={note.id}
      {...toDraft(note)}
    >
      <b>{t(note.title)}</b>
      <span className={styles['top']}>
        {diagram ? <MiniBoard position={played(diagram)} size={92} /> : <q>{t(note.words ?? '')}</q>}
      </span>
      <span className={styles['foot']}>
        <Portrait {...faceOf(giverOf(note))} />
        <span>{t(note.giver)}</span>
        {isFresh && (
          <em title={t('Ещё не прочитана')}>
            <span className={book['hidden']}>{t('Ещё не прочитана')}</span>
          </em>
        )}
      </span>
    </a>
  )
}

/** Рисунок после всех ходов: многие начинаются с пустой доски. */
function played(diagram: Diagram): Diagram {
  const stones = [...framesOf(diagram).at(-1)!.stones]
  const of = (color: Color) => stones.filter(([, own]) => own === color).map(([point]) => point)
  return { ...diagram, black: of('B'), white: of('W') }
}

/** Карточка рубашкой вверх: у кого она и сколько их ещё. */
export function EmptyCard({ who, count }: { who: string; count: number }) {
  const i18n = useI18n()
  return (
    <a className={cx(styles['sheet'], styles['empty'])} {...linkTo({ screen: 'play' })}>
      <Portrait {...faceOf(personByName(who)!)} />
      <b>{remainingAt(who, count, i18n)}</b>
    </a>
  )
}
