// Записки. Начало главы: слева район, справа список. Записка занимает разворот: слева слова, справа доски.
// На узком экране каждый разворот это одна страница.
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
import { ChapterFace, Remaining } from './ChapterFace.tsx'
import { chapters, openNotes } from './chapters.ts'
import { Missing } from './Missing.tsx'
import { NoteAlone, noteSpread } from './NoteSpread.tsx'
import { NoteList } from './NoteList.tsx'

export function NotesPage({ at }: { at: string | undefined }) {
  const { t } = useI18n()
  const isWide = useIsWide()
  // Записка, которую читают, не перестаёт быть новой в списке, пока страницу не открыли снова.
  const [state] = useState(getSaved)
  const open = openNotes(state, at)
  const { shown, asked } = open
  const chapter = chapters[open.chapter]!
  const pages = () => {
    if (shown)
      return isWide
        ? noteSpread(shown, open)
        : { right: <NoteAlone key={shown.id} note={shown} open={open} /> }
    if (asked && !isWide) return { right: <Missing note={asked} /> }
    const list = <NoteList open={open} state={state} />
    if (isWide)
      return {
        left: (
          <ChapterFace open={open}>
            <Remaining open={open} />
          </ChapterFace>
        ),
        right: asked ? <Missing note={asked} /> : list,
      }
    return {
      left: (
        <ChapterFace open={open}>
          {list}
          <Remaining open={open} />
        </ChapterFace>
      ),
    }
  }
  return (
    <div className={book['book']}>
      <Spread
        book="notes"
        at={open.at}
        bar={
          <>
            <BackLink
              className={asked ? undefined : book['arrow']}
              {...(asked ? toNote(`c${open.chapter + 1}`) : toBook({ shelf: 'all' }))}
            >
              {asked ? t(chapter.name) : t('Полка')}
            </BackLink>
            <div className={asked ? book['aside'] : book['title']}>
              <b className={book['name']}>{t('Записки')}</b>
            </div>
          </>
        }
        tabs={(isWide || !asked) && <Chapters now={open.chapter} reached={open.reached} />}
        {...pages()}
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
