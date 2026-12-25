import type { Note } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import { faceOf, type Saved } from '../../../model/index.ts'
import book from '../Book.module.css'
import { toNote } from '../links.ts'
import type { OpenNotes } from './chapters.ts'
import { giverOf, isFresh, numberOf } from './collected.ts'
import styles from './Notes.module.css'

/** Записки главы по порядку. Которых ещё нет, стоят пустыми местами: видно, сколько в главе страниц. */
export function NoteList({ open: { all, have }, state }: { open: OpenNotes; state: Saved }) {
  return (
    <ul className={cx(book['scroll'], book['above'], styles['list'])} data-scroll>
      {all.map((note) =>
        have.includes(note) ? (
          <li key={note.id}>
            <Row note={note} state={state} />
          </li>
        ) : (
          <li key={note.id} className={styles['blank']} aria-hidden="true">
            <Portrait {...faceOf(giverOf(note))} className={styles['face']} />
            <i />
          </li>
        ),
      )}
    </ul>
  )
}

function Row({ note, state }: { note: Note; state: Saved }) {
  const { t } = useI18n()
  return (
    <a className={styles['note']} {...toNote(numberOf(note))}>
      <Portrait {...faceOf(giverOf(note))} className={styles['face']} />
      <span>
        <b>{t(note.title)}</b>
        <small>{t(note.about)}</small>
      </span>
      {isFresh(state, note) ? (
        <em title={t('Ещё не прочитана')}>
          <span className={book['hidden']}>{t('Ещё не прочитана')}</span>
        </em>
      ) : (
        state.book?.note === note.id && <Icon name="bookmark" />
      )}
    </a>
  )
}
