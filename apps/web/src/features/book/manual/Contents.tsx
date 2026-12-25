// Книга раскрыта на оглавлении: слева главы части, справа вступление и глава, с которой продолжать.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getSaved, setBookmark } from '../../../model/index.ts'
import book from '../Book.module.css'
import { toPage } from '../links.ts'
import { scrollerOf } from '../spread/scroller.ts'
import { useIsWide } from '../spread/use-is-wide.ts'
import styles from './Contents.module.css'
import { ContentsSpread } from './ManualSpread.tsx'
import { PartList } from './PartList.tsx'
import { isRead, pagesOf, partAt, partOf } from './parts.ts'
import { prefaces } from './prefaces.ts'

/** Где остановились: оглавление той же части откроется на том же месте. */
let last = { part: '', top: 0 }
function useSameTop(part: string) {
  const place = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const scroller = scrollerOf(place.current!.querySelector<HTMLElement>('ul')!)
    if (last.part === part) scroller.scrollTop = last.top
    const remember = () => (last = { part, top: scroller.scrollTop })
    scroller.addEventListener('scroll', remember)
    return () => scroller.removeEventListener('scroll', remember)
  }, [part])
  return place
}

export function Contents({ manual, at }: { manual: Manual; at: string | undefined }) {
  const [state] = useState(getSaved)
  const isWide = useIsWide()
  useEffect(() => setBookmark({ last: 'manual' }), [])
  const bookmark = manual.pages.find(({ id }) => id === state.book?.page)
  const part = partAt(manual, at) ?? (bookmark ? partOf(manual, bookmark) : manual.parts[0]!)
  const place = useSameTop(part.id)
  const pages = pagesOf(manual, part.pages)
  const here = bookmark && pages.includes(bookmark) ? bookmark : undefined
  const next = here ?? pages.find((page) => !isRead(state, page)) ?? pages[0]!
  const go = <Go page={next} isBookmark={!!here} />
  return (
    <div ref={place} className={book['book']}>
      <ContentsSpread
        manual={manual}
        part={part}
        state={state}
        left={
          <PartList
            manual={manual}
            part={part}
            state={state}
            bookmark={here}
            preface={isWide ? [] : prefaces[part.id]!}
          >
            {!isWide && go}
          </PartList>
        }
        right={
          isWide && (
            <Preface key={part.id} part={part}>
              {go}
            </Preface>
          )
        }
      />
    </div>
  )
}

/** Вступление части: с него начинают читать, дальше страница за страницей. */
function Preface({ part, children }: { part: ManualPart; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <article className={cx(book['scroll'], book['above'], styles['preface'])}>
      {prefaces[part.id]!.map((text) => (
        <p key={text}>{t(text)}</p>
      ))}
      {children}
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
