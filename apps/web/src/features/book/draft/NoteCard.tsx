import { MiniBoard } from '@tropa/board'
import { type Diagram, type Note, personByName } from '@tropa/content'
import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Icon, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import book from '../Book.module.css'
import { colorOf, giverOf } from '../notes/collected.ts'
import { remainingAt } from '../notes/remaining.ts'
import { framesOf } from '../player/frames.ts'
import { LIGHT_PAPER } from './Themed.tsx'
import styles from './NoteCard.module.css'

/** Карточка записки: рисунок или слова того, кто отдал, под ними название. */
export function NoteCard(props: { note: Note; isFresh: boolean; onOpen(note: Note): void }) {
  const { note, isFresh, onOpen } = props
  const { t } = useI18n()
  const diagram = note.parts!.find((part) => typeof part !== 'string')
  return (
    <button
      type="button"
      className={styles['card']}
      data-tone="light"
      style={{ ...LIGHT_PAPER, '--c': colorOf(note) } as CSSProperties}
      data-note={note.id}
      onClick={() => onOpen(note)}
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

/** Неоткрытые записки у соперника: приглушённая карточка с замком в той же сетке. */
export function LockedCard({ who, count }: { who: string; count: number }) {
  const i18n = useI18n()
  const rival = personByName(who)!
  return (
    <button type="button" className={styles['locked']} onClick={() => go({ screen: 'play', rival })}>
      <span className={styles['lock']}>
        <Portrait {...faceOf(rival)} />
        <Icon name="lock" />
      </span>
      <b>{remainingAt(who, count, i18n)}</b>
    </button>
  )
}

/** Рисунок после всех ходов: многие начинаются с пустой доски. */
function played(diagram: Diagram): Diagram {
  const stones = [...framesOf(diagram).at(-1)!.stones]
  const of = (color: Color) => stones.filter(([, own]) => own === color).map(([point]) => point)
  return { ...diagram, black: of('B'), white: of('W') }
}
