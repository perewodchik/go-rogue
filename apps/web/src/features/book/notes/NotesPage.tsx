// Записки. На широком экране разворот: слева список главы, справа записка. На узком это две страницы.
import { useI18n } from '@tropa/i18n'
import { cx, findTheme } from '@tropa/ui'
import { type CSSProperties, useState } from 'react'
import { getSaved } from '../../../model/index.ts'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toNote } from '../links.ts'
import { chapters, openNotes } from './chapters.ts'
import { NoteList } from './NoteList.tsx'
import { NoteText } from './NoteText.tsx'
import styles from './Notes.module.css'
import { useIsWide } from './use-is-wide.ts'

export function NotesPage({ at }: { at: string | undefined }) {
  const { t } = useI18n()
  const isWide = useIsWide()
  // Записка, которую читают, не перестаёт быть новой в списке, пока страницу не открыли снова.
  const [state] = useState(getSaved)
  const open = openNotes(state, at, isWide)
  const isAlone = !isWide && !!open.asked
  const chapter = chapters[open.chapter]!
  return (
    <div className={cx(book['book'], styles['root'], styles['notes'])}>
      <div className={cx(book['top'], styles['top'])}>
        <BackLink
          className={styles['back']}
          {...(isAlone ? toNote(`c${open.chapter + 1}`) : toBook({ shelf: 'all' }))}
        >
          {isAlone ? t(chapter.name) : t('Полка')}
        </BackLink>
        <b>{t('Записки')}</b>
      </div>
      {!isAlone && <Chapters now={open.chapter} reached={open.reached} />}
      <div className={cx(book['binding'], styles['binding'])}>
        <div className={cx(book['sheet'], isWide && styles['two'])}>
          {!isAlone && <NoteList open={open} state={state} />}
          {(isWide || open.asked) && (
            <NoteText key={open.shown?.title} open={open} className={styles['text']} />
          )}
        </div>
      </div>
    </div>
  )
}

function Chapters({ now, reached }: { now: number; reached: number }) {
  const { t } = useI18n()
  return (
    <nav className={styles['chapters']} aria-label={t('Главы')}>
      {chapters.map(({ name, district }, i) => {
        const { cloth, 'cloth-ink': ink } = findTheme(district.id).colors
        return (
          <a
            key={name}
            {...toNote(`c${i + 1}`)}
            className={i > reached ? styles['far'] : undefined}
            style={{ '--m': cloth, '--mi': ink } as CSSProperties}
            aria-current={i === now || undefined}
            title={t(name)}
          >
            <i>{i + 1}</i>
            <span>{t(name)}</span>
          </a>
        )
      })}
    </nav>
  )
}
