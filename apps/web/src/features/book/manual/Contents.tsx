// Книга раскрыта на оглавлении: слева страницы части, справа выбранная. Сначала та, с которой продолжать.
import type { Manual, ManualPage } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getSaved, setBookmark } from '../../../model/index.ts'
import book from '../Book.module.css'
import { toPage } from '../links.ts'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { scrollerOf } from '../spread/scroller.ts'
import { useIsWide } from '../spread/use-is-wide.ts'
import styles from './Contents.module.css'
import { ContentsSpread } from './ManualSpread.tsx'
import { PartList } from './PartList.tsx'
import { isRead, pagesOf, partAt, partOf } from './parts.ts'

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
  const hasBookmark = !!bookmark && pages.includes(bookmark)
  const [picked, setPicked] = useState<ManualPage>()
  const next = hasBookmark ? bookmark : (pages.find((page) => !isRead(state, page)) ?? pages[0]!)
  const shown = isWide && picked && pages.includes(picked) ? picked : next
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
            shown={isWide || hasBookmark ? shown : undefined}
            onShow={isWide ? setPicked : undefined}
          >
            {!isWide && <Go page={next} isBookmark={hasBookmark} className={styles['wide']} />}
          </PartList>
        }
        right={isWide && <Opening key={shown.id} page={shown} isBookmark={shown === bookmark} />}
      />
    </div>
  )
}

interface OpeningProps {
  page: ManualPage
  isBookmark: boolean
}
/** Начало страницы: рисунок, название и главная мысль. */
function Opening({ page, isBookmark }: OpeningProps) {
  const { t } = useI18n()
  const diagram = page.steps.find((step) => step.diagram)?.diagram
  const [player] = useState(() => diagram && new MovePlayer(diagram))
  return (
    <article className={styles['opening']}>
      {player && diagram && <DiagramBoard player={player} diagram={diagram} className={styles['board']} />}
      <div>
        <h2>{t(page.title)}</h2>
        <p>{t(page.lead)}</p>
        {page.from && <p className={book['from']}>{t('для {k}', { k: t(page.from) })}</p>}
        <Go page={page} isBookmark={isBookmark} />
      </div>
    </article>
  )
}

function Go({ page, isBookmark, className }: OpeningProps & { className?: string | undefined }) {
  const { t } = useI18n()
  return (
    <ButtonLink variant="primary" className={cx(styles['go'], className)} {...toPage(page.id)}>
      <Icon name={isBookmark ? 'bookmark' : 'book'} />
      <span>{className ? t(page.title) : isBookmark ? t('Читать дальше') : t('Открыть')}</span>
    </ButtonLink>
  )
}
