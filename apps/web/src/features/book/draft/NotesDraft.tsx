// Черновик: записки без книги. Карточки лежат стопками по районам, открытую читают как лист из стопки.
// Живёт во вкладке «Разработка», настоящая страница «Книга» о нём не знает. Понравится, займёт её место.
import { Segmented } from '@tropa/ui'
import { useState } from 'react'
import { getSaved } from '../../../model/index.ts'
import { toNote } from '../links.ts'
import { chapterAt, chaptersOf, openDraft } from './draft-chapters.ts'
import styles from './NotesDraft.module.css'
import { Reader } from './Reader.tsx'
import { Wall } from './Wall.tsx'

type Scope = 'mine' | 'all'
const SCOPES = [
  { value: 'mine', label: 'Мои' },
  { value: 'all', label: 'Все готовые' },
] as const
/** Помним, пока открыта вкладка: из записки возвращаемся к тем же листкам. */
let lastScope: Scope = 'mine'

/** page: номер записки, как в адресе настоящей книги. */
export default function NotesDraft({ page }: { page?: string }) {
  const [state] = useState(getSaved)
  const [scope, setScope] = useState(lastScope)
  const chapters = chaptersOf(state, scope === 'all')
  const place = chapterAt(chapters, page)
  const pick = (scope: Scope) => {
    lastScope = scope
    setScope(scope)
  }
  if (place) return <Reader {...place} onOpen={openDraft} />
  return (
    <div>
      <div className={styles['about']}>
        <p>
          Черновик вместо разворота книги, сама «Книга» не тронута. <a {...toNote()}>Открыть в «Книге»</a>
        </p>
        <Segmented label="Чьи записки" options={SCOPES} value={scope} onChange={pick} />
      </div>
      <Wall chapters={chapters} state={state} onOpen={openDraft} />
    </div>
  )
}
