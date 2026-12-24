// Записки. На широком экране разворот: слева список главы, справа записка. На узком это две страницы.
import { useI18n } from '@tropa/i18n'
import { findTheme } from '@tropa/ui'
import { useState } from 'react'
import { getSaved } from '../../../model/index.ts'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toNote } from '../links.ts'
import { BookTabs } from '../spread/BookTabs.tsx'
import { Spread } from '../spread/Spread.tsx'
import { useIsWide } from '../spread/use-is-wide.ts'
import { chapters, openNotes } from './chapters.ts'
import { NoteList } from './NoteList.tsx'
import { NoteText } from './NoteText.tsx'

export function NotesPage({ at }: { at: string | undefined }) {
  const { t } = useI18n()
  const isWide = useIsWide()
  // Записка, которую читают, не перестаёт быть новой в списке, пока страницу не открыли снова.
  const [state] = useState(getSaved)
  const open = openNotes(state, at, isWide)
  const isAlone = !isWide && !!open.asked
  const chapter = chapters[open.chapter]!
  return (
    <div className={book['book']}>
      <Spread
        book="notes"
        bar={
          <>
            <BackLink {...(isAlone ? toNote(`c${open.chapter + 1}`) : toBook({ shelf: 'all' }))}>
              {isAlone ? t(chapter.name) : t('Полка')}
            </BackLink>
            <b className={book['name']}>{t('Записки')}</b>
          </>
        }
        tabs={!isAlone && <Chapters now={open.chapter} reached={open.reached} />}
        left={!isAlone && <NoteList open={open} state={state} />}
        right={(isWide || open.asked) && <NoteText key={open.shown?.title} open={open} />}
      />
    </div>
  )
}

function Chapters({ now, reached }: { now: number; reached: number }) {
  const { t } = useI18n()
  const tabs = chapters.map(({ name, district }, i) => {
    const { cloth, 'cloth-ink': ink } = findTheme(district.id).colors
    return { name: t(name), link: toNote(`c${i + 1}`), colors: { cloth, ink }, isFar: i > reached }
  })
  return <BookTabs label={t('Главы')} tabs={tabs} now={now} />
}
