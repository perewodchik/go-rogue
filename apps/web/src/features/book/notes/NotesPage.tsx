// Записки в «Знаниях»: список карточек по главам и отдельный лист для чтения.
import { useI18n } from '@tropa/i18n'
import { Page } from '@tropa/ui'
import { useState } from 'react'
import { getSaved } from '../../../model/index.ts'
import { BackLink } from '../BackLink.tsx'
import { chapterAt, chaptersOf, openBookNote } from '../draft/draft-chapters.ts'
import { Reader } from '../draft/Reader.tsx'
import { Wall } from '../draft/Wall.tsx'
import { toBook } from '../links.ts'
import { TrailBack } from '../TrailBack.tsx'

export function NotesPage({ at }: { at: string | undefined }) {
  const { t } = useI18n()
  // Записка, которую читают, не перестаёт быть новой в списке, пока страницу не открыли снова.
  const [state] = useState(getSaved)
  const chapters = chaptersOf(state, false)
  const place = chapterAt(chapters, at)
  return (
    <Page>
      {place ? (
        <Reader {...place} onOpen={openBookNote} />
      ) : (
        <Wall
          chapters={chapters}
          state={state}
          back={
            <>
              <BackLink {...toBook({ shelf: 'all' })}>{t('Знания')}</BackLink>
              <TrailBack always />
            </>
          }
          onOpen={openBookNote}
        />
      )}
    </Page>
  )
}
