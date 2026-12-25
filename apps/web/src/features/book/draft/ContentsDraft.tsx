// Черновик: оглавление учебника деревом на странице самой книги. Слева части, раскрытая показывает главы,
// справа её вступление. Живёт во вкладке «Разработка», настоящее оглавление о нём не знает.
import { loadManual, type Manual, type ManualPage, type ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { type CSSProperties, type ReactNode, use, useLayoutEffect, useRef, useState } from 'react'
import { getSaved, type Saved } from '../../../model/index.ts'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toPage } from '../links.ts'
import { contentsTurn } from '../manual/chapter-turn.ts'
import { Go } from '../manual/Contents.tsx'
import { PageRow } from '../manual/PartList.tsx'
import { isRead, pagesOf, partOf } from '../manual/parts.ts'
import { prefaces } from '../manual/prefaces.ts'
import { scrollerOf } from '../spread/scroller.ts'
import { Spread } from '../spread/Spread.tsx'
import { useIsWide } from '../spread/use-is-wide.ts'
import styles from './ContentsDraft.module.css'

export default function ContentsDraft() {
  const manual = use(loadManual())
  const [state] = useState(getSaved)
  const isWide = useIsWide()
  const bookmark = manual.pages.find(({ id }) => id === state.book?.page)
  const last = bookmark ?? nextIn(state, inOrder(manual))
  const [part, setPart] = useState(() => partOf(manual, last))
  const [isOpen, setIsOpen] = useState(true)
  const { root, hold } = useSteadyPlace(isOpen && part.id)
  const toggle = (chosen: ManualPart, button: HTMLElement) => {
    hold(button)
    setIsOpen(chosen !== part || !isOpen)
    setPart(chosen)
  }
  const pages = pagesOf(manual, part.pages)
  const next = !isWide || (bookmark && pages.includes(bookmark)) ? last : nextIn(state, pages)
  const go = <Go page={next} isBookmark={next === bookmark} />
  return (
    <div ref={root} className={styles['draft']}>
      <p className={styles['about']}>
        Черновик, сама «Книга» не тронута. <a {...toPage()}>Сравнить с нынешним</a>
      </p>
      <div className={cx(book['book'], styles['book'])}>
        <Spread
          book="manual"
          at={0}
          numbers={false}
          bar={
            <Bar read={manual.pages.filter((page) => isRead(state, page)).length} all={manual.pages.length} />
          }
          left={
            <Tree {...{ manual, state, bookmark }} open={isOpen ? part : null} onToggle={toggle}>
              {!isWide && go}
            </Tree>
          }
          right={isWide && <Intro part={part}>{go}</Intro>}
          turns={{ onward: contentsTurn(manual, part, 1), back: contentsTurn(manual, part, -1) }}
        />
      </div>
    </div>
  )
}

const inOrder = (manual: Manual): ManualPage[] => manual.parts.flatMap(({ pages }) => pagesOf(manual, pages))
const nextIn = (state: Saved, pages: ManualPage[]): ManualPage =>
  pages.find((page) => !isRead(state, page)) ?? pages[0]!

/**
 * Глава с закладкой сразу на виду. А когда выше сворачивается другая часть, нажатая остаётся под пальцем.
 */
function useSteadyPlace(open: string | false) {
  const root = useRef<HTMLDivElement>(null)
  const held = useRef<{ button: HTMLElement; top: number } | null>(null)
  useLayoutEffect(() => {
    if (held.current) {
      const { button, top } = held.current
      scrollerOf(button).scrollTop += button.getBoundingClientRect().top - top
      return
    }
    const row = root.current!.querySelector<HTMLElement>('[aria-current]')
    if (!row) return
    const scroller = scrollerOf(row)
    const [page, { top, bottom }] = [scroller.getBoundingClientRect(), row.getBoundingClientRect()]
    if (bottom > page.bottom - 90) scroller.scrollTop += top - page.top - page.height / 2
  }, [open])
  const hold = (button: HTMLElement) => (held.current = { button, top: button.getBoundingClientRect().top })
  return { root, hold }
}

function Bar({ read, all }: { read: number; all: number }) {
  const { t } = useI18n()
  return (
    <>
      <BackLink {...toBook({ shelf: 'all' })}>{t('Полка')}</BackLink>
      <h1 className={book['name']}>{t('Учебник')}</h1>
      <p className={book['where']}>
        {t('Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц', {
          k: read,
          n: all,
        })}
      </p>
    </>
  )
}

interface TreeProps {
  manual: Manual
  state: Saved
  bookmark: ManualPage | undefined
  open: ManualPart | null
  onToggle(part: ManualPart, button: HTMLElement): void
  children: ReactNode
}
function Tree({ manual, state, bookmark, open, onToggle, children }: TreeProps) {
  const { t } = useI18n()
  return (
    <section className={cx(book['scroll'], book['above'], styles['contents'])} data-scroll>
      <h2>{t('Оглавление')}</h2>
      {children}
      <ul className={styles['tree']}>
        {manual.parts.map((part) => (
          <Part
            key={part.id}
            {...{ part, state, bookmark }}
            pages={pagesOf(manual, part.pages)}
            isOpen={part === open}
            onToggle={(button) => onToggle(part, button)}
          />
        ))}
      </ul>
    </section>
  )
}

interface PartProps {
  part: ManualPart
  pages: ManualPage[]
  state: Saved
  bookmark: ManualPage | undefined
  isOpen: boolean
  onToggle(button: HTMLElement): void
}
function Part({ part, pages, state, bookmark, isOpen, onToggle }: PartProps) {
  const { t } = useI18n()
  const read = pages.filter((page) => isRead(state, page)).length
  const isDone = read === pages.length
  const list = `part-${part.id}`
  return (
    <li className={cx(isOpen && styles['open'])} style={{ '--rows': pages.length } as CSSProperties}>
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={list}
          onClick={(event) => onToggle(event.currentTarget)}
        >
          <Icon name="next" />
          <span>{t(part.title)}</span>
          <i />
          <em className={cx(isDone && styles['done'])}>
            {isDone && <Icon name="tick" />}
            {read} из {pages.length}
          </em>
        </button>
      </h3>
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

/** Правая страница: о чём раскрытая часть и с какой главы её читать. */
function Intro({ part, children }: { part: ManualPart; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <article key={part.id} className={cx(book['scroll'], book['above'], styles['intro'])}>
      <header>
        <h2>{t(part.title)}</h2>
        <p>{t(part.about)}</p>
      </header>
      {children}
      {prefaces[part.id]!.map((text) => (
        <p key={text}>{t(text)}</p>
      ))}
    </article>
  )
}
