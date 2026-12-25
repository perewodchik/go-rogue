// Черновик: оглавление учебника деревом. Части раскрываются на месте, у каждой видно, сколько прочитано.
// Живёт во вкладке «Разработка», настоящее оглавление о нём не знает. Понравится, займёт его место.
import { loadManual, type Manual, type ManualPage, type ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { type CSSProperties, use, useLayoutEffect, useRef, useState } from 'react'
import { getSaved, type Saved } from '../../../model/index.ts'
import { toPage } from '../links.ts'
import { isRead, pagesOf, partOf } from '../manual/parts.ts'
import { PageRow } from '../manual/PartList.tsx'
import styles from './ContentsDraft.module.css'

export default function ContentsDraft() {
  const manual = use(loadManual())
  const [state] = useState(getSaved)
  const place = placeOf(manual, state)
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set([place.part.id]))
  const root = useShownPlace()
  const toggle = (id: string) => {
    const next = new Set(open)
    if (!next.delete(id)) next.add(id)
    setOpen(next)
  }
  const read = manual.pages.filter((page) => isRead(state, page)).length
  return (
    <div ref={root} className={styles['draft']}>
      <p className={styles['about']}>
        Черновик оглавления, сама «Книга» не тронута. <a {...toPage()}>Сравнить с нынешним</a>
      </p>
      <Heading read={read} all={manual.pages.length} place={place} />
      <ul className={styles['tree']}>
        {manual.parts.map((part) => (
          <Part
            key={part.id}
            part={part}
            pages={pagesOf(manual, part.pages)}
            state={state}
            bookmark={place.bookmark}
            isOpen={open.has(part.id)}
            onToggle={() => toggle(part.id)}
          />
        ))}
      </ul>
    </div>
  )
}

interface Place {
  part: ManualPart
  /** Глава, которую читали последней. */
  bookmark: ManualPage | undefined
  /** С какой продолжать: с неё же, а без закладки с первой непрочитанной. */
  next: ManualPage
}
function placeOf(manual: Manual, state: Saved): Place {
  const bookmark = manual.pages.find(({ id }) => id === state.book?.page)
  const ordered = manual.parts.flatMap(({ pages }) => pagesOf(manual, pages))
  const next = bookmark ?? ordered.find((page) => !isRead(state, page)) ?? ordered[0]!
  return { part: partOf(manual, next), bookmark, next }
}

/** Глава с закладкой может стоять ниже экрана: тогда открываем сразу на ней. */
function useShownPlace() {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const row = root.current!.querySelector('[aria-current]')
    if (row && row.getBoundingClientRect().bottom > innerHeight * 0.85)
      row.scrollIntoView({ block: 'center' })
  }, [])
  return root
}

function Heading({ read, all, place }: { read: number; all: number; place: Place }) {
  const { t } = useI18n()
  const { next, bookmark } = place
  return (
    <header className={styles['head']}>
      <h1>{t('Учебник')}</h1>
      <div className={styles['total']}>
        <p>
          Прочитано <b>{read}</b> из {all}
        </p>
        <Bar read={read} all={all} />
      </div>
      <ButtonLink variant="primary" wide className={styles['go']} {...toPage(next.id)}>
        <Icon name={bookmark ? 'bookmark' : 'book'} />
        <span>
          <small>{bookmark ? t('Читать дальше') : t('Открыть')}</small>
          {t(next.title)}
        </span>
      </ButtonLink>
    </header>
  )
}

const Bar = ({ read, all }: { read: number; all: number }) => (
  <i className={styles['bar']} style={{ '--part': read / all } as CSSProperties} />
)

interface PartProps {
  part: ManualPart
  pages: ManualPage[]
  state: Saved
  bookmark: ManualPage | undefined
  isOpen: boolean
  onToggle(): void
}
function Part({ part, pages, state, bookmark, isOpen, onToggle }: PartProps) {
  const { t } = useI18n()
  const read = pages.filter((page) => isRead(state, page)).length
  const isDone = read === pages.length
  const list = `part-${part.id}`
  return (
    <li className={cx(styles['part'], isOpen && styles['open'])}>
      <h2>
        <button type="button" aria-expanded={isOpen} aria-controls={list} onClick={onToggle}>
          <Icon name="next" />
          <span className={styles['name']}>
            {t(part.title)}
            <Bar read={read} all={pages.length} />
          </span>
          <span className={cx(styles['count'], isDone && styles['done'])}>
            {isDone && <Icon name="tick" />}
            {read} из {pages.length}
          </span>
        </button>
      </h2>
      <ul id={list} hidden={!isOpen}>
        {isOpen &&
          pages.map((page) => (
            <li key={page.id}>
              <PageRow page={page} from={page.from} isRead={isRead(state, page)} isHere={page === bookmark} />
            </li>
          ))}
      </ul>
    </li>
  )
}
