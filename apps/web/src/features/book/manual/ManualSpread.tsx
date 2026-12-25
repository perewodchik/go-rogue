// Учебник как книга: закладки это части, в начале части слева её оглавление, а страница занимает разворот.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import type { Saved } from '../../../model/index.ts'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toPage } from '../links.ts'
import { BookTabs } from '../spread/BookTabs.tsx'
import { Spread, type Turns } from '../spread/Spread.tsx'
import { useIsWide } from '../spread/use-is-wide.ts'
import { isRead, pagesOf, partAddress, partOf, spreadOf } from './parts.ts'
import { contentsTurn } from './chapter-turn.ts'

interface PageSpreadProps {
  manual: Manual
  page: ManualPage
  /** Который разворот самой страницы: длинная статья занимает их несколько. */
  leaf?: number
  turns?: Turns | undefined
  children: ReactNode
}
/** Открытая страница на весь разворот. В оглавление ведут закладки и ссылка сверху. */
export function PageSpread({ manual, page, leaf = 0, turns, children }: PageSpreadProps) {
  const { t } = useI18n()
  const isWide = useIsWide()
  const part = partOf(manual, page)
  const pages = pagesOf(manual, part.pages)
  const contents = toPage(partAddress(manual, part))
  return (
    <div className={book['book']}>
      <Spread
        book="manual"
        at={spreadOf(manual, part, page)}
        leaf={leaf}
        numbers={[leaf * 2 + 1, leaf * 2 + 2]}
        turns={turns}
        bar={
          <>
            {isWide && <BackLink {...toBook({ shelf: 'all' })}>{t('Полка')}</BackLink>}
            {isWide ? (
              <a className={cx(book['back'], book['plain'])} {...contents}>
                {t('Оглавление')}
              </a>
            ) : (
              <BackLink {...contents}>{t('Оглавление')}</BackLink>
            )}
            <p className={book['where']}>
              <b>{t(part.title)}</b> {t('{k} из {n}', { k: pages.indexOf(page) + 1, n: pages.length })}
            </p>
          </>
        }
        tabs={isWide && <PartTabs manual={manual} now={part} />}
        {...(isWide ? { across: children } : { right: children })}
      />
    </div>
  )
}

interface ContentsSpreadProps {
  manual: Manual
  part: ManualPart
  left: ReactNode
  right: ReactNode
  state: Saved
}
/** Книга раскрыта на оглавлении части. */
export function ContentsSpread({ manual, part, left, right, state }: ContentsSpreadProps) {
  const { t } = useI18n()
  const read = manual.pages.filter((page) => isRead(state, page)).length
  const isWide = useIsWide()
  return (
    <Spread
      book="manual"
      at={spreadOf(manual, part)}
      bar={
        <>
          <BackLink {...toBook({ shelf: 'all' })}>{t('Полка')}</BackLink>
          <h1 className={book['name']}>{t('Учебник')}</h1>
          <p className={book['where']}>
            {read
              ? t('Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц', {
                  k: read,
                  n: manual.pages.length,
                })
              : isWide && t('Страницы можно открывать в любом порядке.')}
          </p>
        </>
      }
      tabs={<PartTabs manual={manual} now={part} />}
      left={left}
      right={right}
      numbers={false}
      turns={{ onward: contentsTurn(manual, part, 1), back: contentsTurn(manual, part, -1) }}
    />
  )
}

function PartTabs({ manual, now }: { manual: Manual; now: ManualPart }) {
  const { t } = useI18n()
  const tabs = manual.parts.map((part) => ({
    name: t(part.title),
    link: toPage(partAddress(manual, part)),
  }))
  return <BookTabs label={t('Части')} tabs={tabs} now={manual.parts.indexOf(now)} />
}
