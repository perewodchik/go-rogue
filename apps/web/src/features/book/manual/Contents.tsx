// Оглавление учебника деревом. Слева части, раскрытая показывает главы, справа её вступление
// и глава, с которой продолжать.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { getSaved, type Saved, setBookmark } from '../../../model/index.ts'
import { turnTo } from '../../../nav/index.ts'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toPage } from '../links.ts'
import { scrollerOf } from '../spread/scroller.ts'
import { Spread } from '../spread/Spread.tsx'
import { useIsWide } from '../spread/use-is-wide.ts'
import { withoutTurn } from '../spread/use-turn.ts'
import { contentsTurn } from './chapter-turn.ts'
import styles from './Contents.module.css'
import { PageRow } from './PageRow.tsx'
import { isRead, pagesOf, partAddress, partAt, partOf, spreadOf } from './parts.ts'
import { prefaces } from './prefaces.ts'

/** at: часть из адреса, c1, c2. Нет её: раскрыта та, где читали. */
export function Contents({ manual, at }: { manual: Manual; at: string | undefined }) {
  const [state] = useState(getSaved)
  const isWide = useIsWide()
  useEffect(() => setBookmark({ last: 'manual' }), [])
  const bookmark = manual.pages.find(({ id }) => id === state.book?.page)
  const last = bookmark ?? nextIn(state, inOrder(manual))
  const part = partAt(manual, at) ?? partOf(manual, last)
  const [closed, setClosed] = useState<ManualPart | null>(null)
  const isOpen = closed !== part
  const { root, hold } = useSteadyPlace(part.id, isOpen, isWide)
  const toggle = (chosen: ManualPart, button: HTMLElement) => {
    hold(button)
    // Часть остаётся в адресе: обновили страницу или вернулись, и раскрыта она же. Лист при этом не летит.
    withoutTurn(() =>
      flushSync(() => {
        setClosed(chosen === part && isOpen ? part : null)
        if (chosen !== part)
          turnTo(
            { screen: 'book', place: { shelf: 'manual', page: partAddress(manual, chosen) } },
            { replace: true },
          )
      }),
    )
  }
  const pages = pagesOf(manual, part.pages)
  const next = !isWide || (bookmark && pages.includes(bookmark)) ? last : nextIn(state, pages)
  // На развороте глава и так рядом в списке: кнопка нужна, только чтобы продолжить с закладки.
  const go = (!isWide || next === bookmark) && <Go page={next} isBookmark={next === bookmark} />
  return (
    <div ref={root} className={book['book']}>
      <Spread
        book="manual"
        at={spreadOf(manual, part)}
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
  )
}

const inOrder = (manual: Manual): ManualPage[] => manual.parts.flatMap(({ pages }) => pagesOf(manual, pages))
const nextIn = (state: Saved, pages: ManualPage[]): ManualPage =>
  pages.find((page) => !isRead(state, page)) ?? pages[0]!

/** Где остановились: оглавление той же части откроется на том же месте. */
let left = { part: '', top: 0 }

/**
 * Вернулись: страница на прежнем месте. Пришли впервые: глава с закладкой или раскрытая часть на виду.
 * А когда выше сворачивается другая часть, нажатая остаётся под пальцем.
 */
function useSteadyPlace(part: string, isOpen: boolean, isWide: boolean) {
  const root = useRef<HTMLDivElement>(null)
  const held = useRef<{ button: HTMLElement; top: number } | null>(null)
  useLayoutEffect(() => {
    const target =
      root.current!.querySelector<HTMLElement>('[data-tree] [aria-current]') ??
      root.current!.querySelector<HTMLElement>('[data-tree] [aria-expanded="true"]')
    const scroller = scrollerOf(root.current!.querySelector<HTMLElement>('[data-tree]')!)
    if (held.current) {
      const { button, top } = held.current
      held.current = null
      scroller.scrollTop += button.getBoundingClientRect().top - top
    } else if (left.part === part) scroller.scrollTop = left.top
    else if (target) {
      const [page, row] = [scroller.getBoundingClientRect(), target.getBoundingClientRect()]
      if (row.bottom > page.bottom - 90) scroller.scrollTop += row.top - page.top - page.height / 2
    }
    const remember = () => (left = { part, top: scroller.scrollTop })
    remember()
    scroller.addEventListener('scroll', remember)
    return () => scroller.removeEventListener('scroll', remember)
    // На развороте прокручивается страница книги, на узком экране весь экран.
  }, [part, isOpen, isWide])
  const hold = (button: HTMLElement) => (held.current = { button, top: button.getBoundingClientRect().top })
  return { root, hold }
}

function Bar({ read, all }: { read: number; all: number }) {
  const { t } = useI18n()
  return (
    <>
      <BackLink className={book['arrow']} {...toBook({ shelf: 'all' })}>
        {t('Полка')}
      </BackLink>
      <div className={book['title']}>
        <h1 className={book['name']}>{t('Учебник')}</h1>
        <p className={book['where']}>
          {t('Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц', {
            k: read,
            n: all,
          })}
        </p>
      </div>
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
      <ul className={styles['tree']} data-tree>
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
            {t('{k} из {n}', { k: read, n: pages.length })}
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

/** Кнопка к главе: с закладки или с первой непрочитанной. */
export function Go({ page, isBookmark }: { page: ManualPage; isBookmark: boolean }) {
  const { t } = useI18n()
  return (
    <ButtonLink variant="primary" className={styles['go']} {...toPage(page.id)}>
      <Icon name={isBookmark ? 'bookmark' : 'book'} />
      <span>
        <small>{isBookmark ? t('Читать дальше') : t('Открыть')}</small>
        {t(page.title)}
      </span>
    </ButtonLink>
  )
}
