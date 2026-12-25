// Глава учебника как книга: над обложкой дорога в оглавление, глава занимает разворот.
import type { Manual, ManualPage } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toBook, toPage } from '../links.ts'
import { Spread, type Turns } from '../spread/Spread.tsx'
import { useIsWide } from '../spread/use-is-wide.ts'
import { pagesOf, partAddress, partOf, spreadOf } from './parts.ts'

interface PageSpreadProps {
  manual: Manual
  page: ManualPage
  /** Который разворот самой страницы: длинная статья занимает их несколько. */
  leaf?: number
  /** Номер первой страницы главы. Нет: ещё не посчитан. */
  first: number | null
  ruler: ReactNode
  turns?: Turns | undefined
  children: ReactNode
}
/** Открытая страница на весь разворот. */
export function PageSpread({ manual, page, leaf = 0, first, ruler, turns, children }: PageSpreadProps) {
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
        numbers={first !== null && [first + leaf * 2, first + leaf * 2 + 1]}
        ruler={ruler}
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
        {...(isWide ? { across: children } : { right: children })}
      />
    </div>
  )
}
