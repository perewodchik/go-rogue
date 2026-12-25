// Записка в книге. На развороте слева тот, кто её отдал, и слова, справа доски.
// Досок нет: слева он во всю страницу, справа слова. На узком экране всё подряд на одной странице.
import type { Diagram, Note } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { artUrl, markRead, setBookmark } from '../../../model/index.ts'
import book from '../Book.module.css'
import { toNote } from '../links.ts'
import type { OpenNotes } from './chapters.ts'
import { colorOf, giverOf, numberOf } from './collected.ts'
import styles from './Note.module.css'
import { NoteBody } from './NoteBody.tsx'
import { Source } from './Source.tsx'

interface NoteProps {
  note: Note
  open: OpenNotes
}

export function noteSpread(note: Note, open: OpenNotes): { left: ReactNode; right: ReactNode } {
  const words = note.parts!.filter((part): part is string => typeof part === 'string')
  const boards = note.parts!.filter((part): part is Diagram => typeof part !== 'string')
  const text = (
    <>
      <Title note={note} />
      <NoteBody parts={words} />
      <Source page={note.page} />
    </>
  )
  return {
    left: (
      <article key={note.id} className={styles['page']} style={{ '--c': colorOf(note) } as CSSProperties}>
        <Reading note={note} />
        <Giver note={note} isWhole={!boards.length} />
        {boards.length > 0 && (
          <div className={cx(book['scroll'], styles['words'])} data-scroll>
            {text}
          </div>
        )}
        <Turn note={note} open={open} to="back" />
      </article>
    ),
    right: (
      <div key={note.id} className={styles['page']}>
        {boards.length ? (
          <div className={cx(book['scroll'], styles['boards'], styles[`n${boards.length}`])} data-scroll>
            <NoteBody parts={boards} isBeside={boards.length > 1} />
          </div>
        ) : (
          <div className={cx(book['scroll'], styles['words'], styles['only'])} data-scroll>
            {text}
          </div>
        )}
        <Turn note={note} open={open} to="onward" />
      </div>
    ),
  }
}

export function NoteAlone({ note, open }: NoteProps) {
  return (
    <article className={styles['page']}>
      <Reading note={note} />
      <Giver note={note} />
      <div className={styles['words']}>
        <Title note={note} />
        <NoteBody parts={note.parts!} />
        <Source page={note.page} />
      </div>
      <Turn note={note} open={open} to="onward" />
    </article>
  )
}

/** Открытая записка прочитана, и закладка теперь на ней. */
function Reading({ note }: { note: Note }) {
  useEffect(() => {
    setBookmark({ last: 'notes', note: note.id })
    markRead(note.id)
  }, [note])
  return null
}

const Title = ({ note }: { note: Note }) => {
  const { t } = useI18n()
  return <h1 className={styles['title']}>{t(note.title)}</h1>
}

/** Кто отдал записку и что при этом сказал. */
function Giver({ note, isWhole }: { note: Note; isWhole?: boolean }) {
  const { t } = useI18n()
  return (
    <figure
      className={cx(styles['giver'], isWhole && styles['whole'])}
      style={{ '--c': colorOf(note) } as CSSProperties}
    >
      <img src={artUrl(giverOf(note))} alt="" />
      <figcaption>
        <b>{t(note.giver)}</b>
        <span>{t(note.words ?? '')}</span>
      </figcaption>
    </figure>
  )
}

/** Нижний угол страницы: соседняя записка главы. За последней и перед первой стоит начало главы. */
function Turn({ note, open: { have, chapter }, to }: NoteProps & { to: 'back' | 'onward' }) {
  const { t } = useI18n()
  const isBack = to === 'back'
  const near = have[have.indexOf(note) + (isBack ? -1 : 1)]
  return (
    <footer className={cx(styles['turn'], styles[to])}>
      <ButtonLink {...toNote(near ? numberOf(near) : `c${chapter + 1}`)}>
        {isBack && <Icon name="stepBack" />}
        <span>{near ? t(near.title) : t('К началу главы')}</span>
        {!isBack && near && <Icon name="stepForward" />}
      </ButtonLink>
    </footer>
  )
}
