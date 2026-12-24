// Оглавление учебника: части, страницы и отметки о прочитанном.
import { MiniBoard } from '@tropa/board'
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getSaved, type Saved, setBookmark } from '../../../model/index.ts'
import { prefersCalm } from '../../../platform/index.ts'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toPage } from '../links.ts'
import styles from './Contents.module.css'

const isRead = (state: Saved, { id }: ManualPage) => !!state.read[`manual/${id}`]

/** Где остановились: оглавление откроется на том же месте. */
let lastTop = 0
function useSameTop() {
  const place = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const scroller = place.current!.closest('main')!
    if (lastTop) scroller.scrollTop = lastTop
    const remember = () => (lastTop = scroller.scrollTop)
    scroller.addEventListener('scroll', remember)
    return () => scroller.removeEventListener('scroll', remember)
  }, [])
  return place
}

export function Contents({ manual }: { manual: Manual }) {
  const { t } = useI18n()
  const [state] = useState(getSaved)
  const place = useSameTop()
  useEffect(() => setBookmark({ last: 'manual' }), [])
  const { parts, pages } = manual
  const bookmark = pages.find(({ id }) => id === state.book?.page)
  const read = { k: pages.filter((page) => isRead(state, page)).length, n: pages.length }
  return (
    <div ref={place} className={cx(book['book'], styles['root'], styles['contents'])}>
      <div className={book['binding']}>
        <div className={cx(book['sheet'], styles['sheet'])}>
          <header className={styles['head']}>
            <BackLink className={styles['back']} {...toBook({ shelf: 'all' })}>
              {t('Полка')}
            </BackLink>
            <h1>{t('Учебник')}</h1>
            <p className={book['hint']}>
              {read.k
                ? t(
                    'Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц',
                    read,
                  )
                : t('Страницы можно открывать в любом порядке.')}
            </p>
            {bookmark && (
              <ButtonLink
                variant="primary"
                className={styles['main']}
                title={t('Читать дальше')}
                {...toPage(bookmark.id)}
              >
                <Icon name="bookmark" />
                <span>{t(bookmark.title)}</span>
              </ButtonLink>
            )}
            <Jump parts={parts} />
          </header>
          {parts.map((part) => (
            <Part
              key={part.id}
              part={part}
              pages={part.pages.flatMap((id) => pages.find((page) => page.id === id) ?? [])}
              state={state}
              bookmark={bookmark}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const anchorOf = (part: ManualPart) => `part-${part.id}`
/** На телефоне: сразу к нужной части. */
function Jump({ parts }: { parts: ManualPart[] }) {
  const { t } = useI18n()
  const jump = (part: ManualPart) =>
    document
      .getElementById(anchorOf(part))!
      .scrollIntoView({ behavior: prefersCalm() ? 'auto' : 'smooth', block: 'start' })
  return (
    <nav className={styles['jump']} aria-label={t('Части')}>
      {parts.map((part) => (
        <button key={part.id} type="button" onClick={() => jump(part)}>
          {t(part.title)}
        </button>
      ))}
    </nav>
  )
}

interface PartProps {
  part: ManualPart
  pages: ManualPage[]
  state: Saved
  bookmark: ManualPage | undefined
}
function Part({ part, pages, state, bookmark }: PartProps) {
  const { t } = useI18n()
  const read = pages.filter((page) => isRead(state, page)).length
  // Если сила у всех страниц одна, пишем её один раз в заголовке.
  const from = pages[0]?.from
  const common = pages.length > 1 && from && pages.every((page) => page.from === from) ? from : null
  return (
    <section className={styles['part']} id={anchorOf(part)}>
      <header>
        <h2>{t(part.title)}</h2>
        <p>{t(part.about)}</p>
        {common && <p className={book['from']}>{t('для {k}', { k: t(common) })}</p>}
        {read > 0 && (
          <p className={styles['count']}>
            <Icon name="tick" />
            {t('{k} из {n}', { k: read, n: pages.length })}
          </p>
        )}
      </header>
      <ul>
        {pages.map((page) => (
          <li key={page.id}>
            <Row
              page={page}
              from={page.from === common ? undefined : page.from}
              isRead={isRead(state, page)}
              isBookmark={page === bookmark}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

interface RowProps {
  page: ManualPage
  from: string | undefined
  isRead: boolean
  isBookmark: boolean
}
function Row({ page, from, isRead, isBookmark }: RowProps) {
  const { t } = useI18n()
  const picture = page.steps.find((step) => step.diagram)?.diagram
  return (
    <a className={styles['row']} {...toPage(page.id)} aria-current={isBookmark || undefined}>
      <i className={styles['thumb']}>
        {picture ? (
          <MiniBoard position={picture} size={52} className={styles['board']} />
        ) : (
          <Icon name="lesson" />
        )}
      </i>
      <span>
        <b>{t(page.title)}</b>
        {from && <small>{t('для {k}', { k: t(from) })}</small>}
      </span>
      {isRead && (
        <em title={t('Прочитано')}>
          <Icon name="tick" />
          <span className={book['hidden']}>{t('Прочитано')}</span>
        </em>
      )}
    </a>
  )
}
