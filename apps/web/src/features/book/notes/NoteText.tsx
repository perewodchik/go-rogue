import type { Note } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon, Portrait } from '@tropa/ui'
import { type CSSProperties, useEffect } from 'react'
import { artUrl, faceOf, markRead, setBookmark } from '../../../model/index.ts'
import { toNote } from '../links.ts'
import { chapters, type OpenNotes } from './chapters.ts'
import { colorOf, giverOf, numberOf } from './collected.ts'
import { NoteBody } from './NoteBody.tsx'
import styles from './NoteText.module.css'

/** Сама записка. Нет её: кто отдаст. */
export function NoteText({ open, className }: { open: OpenNotes; className?: string | undefined }) {
  const { shown, have } = open
  return (
    <article className={cx(styles['text'], className)}>
      {shown ? <Read note={shown} next={have[have.indexOf(shown) + 1]} /> : <Missing open={open} />}
    </article>
  )
}

function Read({ note, next }: { note: Note; next: Note | undefined }) {
  const { t } = useI18n()
  useEffect(() => {
    setBookmark({ last: 'notes', note: note.title })
    markRead(note.title)
  }, [note])
  return (
    <>
      <header>
        <p className={styles['quote']} style={{ '--c': colorOf(note) } as CSSProperties}>
          <Portrait {...faceOf(giverOf(note))} />
          <span>{t(note.words ?? '')}</span>
        </p>
        <h2>{t(note.title)}</h2>
      </header>
      <NoteBody parts={note.parts!} />
      <footer>
        <Source page={note.page} />
        {next && (
          <ButtonLink className={styles['other']} {...toNote(numberOf(next))}>
            <span>{t(next.title)}</span>
            <Icon name="stepForward" />
          </ButtonLink>
        )}
      </footer>
    </>
  )
}

function Source({ page }: { page: string }) {
  const { t } = useI18n()
  const SLOT = '\u0001'
  const [before, after] = t('По статье {a}, Sensei’s Library', { a: SLOT }).split(SLOT)
  return (
    <details className={styles['source']}>
      <summary>{t('Источник')}</summary>
      <p>
        {before}
        <a href={`https://senseis.xmp.net/?${encodeURI(page)}`} target="_blank" rel="noopener">
          {page}
        </a>
        {after}
      </p>
    </details>
  )
}

function Missing({ open: { asked, chapter, reached } }: { open: OpenNotes }) {
  const { t } = useI18n()
  if (asked)
    return (
      <div className={styles['empty']}>
        <Portrait {...faceOf(giverOf(asked))} />
        <h2>{t(asked.title)}</h2>
        <p>{t('Этой записки у вас ещё нет. Её отдаст соперник после партии.')}</p>
      </div>
    )
  if (chapter > reached)
    return (
      <div className={styles['empty']}>
        <img src={artUrl(chapters[chapter]!.district.picture)} alt="" />
        <p>{t('Сюда вы ещё не дошли.')}</p>
      </div>
    )
  return (
    <div className={styles['empty']}>
      <p>
        {t('Здесь появятся записки. Их отдают соперники после партии, и после победы, и после поражения.')}
      </p>
    </div>
  )
}
