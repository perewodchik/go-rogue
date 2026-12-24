// Оглавление одной части: её страницы и отметки о прочитанном.
import { MiniBoard } from '@tropa/board'
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import type { ReactNode } from 'react'
import type { Saved } from '../../../model/index.ts'
import book from '../Book.module.css'
import { toPage } from '../links.ts'
import { isRead, pagesOf } from './parts.ts'
import styles from './PartList.module.css'

interface PartListProps {
  manual: Manual
  part: ManualPart
  state: Saved
  /** Страница, которая открыта справа. */
  shown: ManualPage | undefined
  /** Стоит рядом с открытой страницей: заголовок экрана тогда у неё, а это навигация. */
  isBeside?: boolean
  children?: ReactNode
}
export function PartList({ manual, part, state, shown, isBeside, children }: PartListProps) {
  const { t } = useI18n()
  const pages = pagesOf(manual, part.pages)
  // Если сила у всех страниц одна, пишем её один раз в заголовке.
  const from = pages[0]?.from
  const common = pages.length > 1 && from && pages.every((page) => page.from === from) ? from : null
  const [Block, Title] = isBeside ? (['nav', 'p'] as const) : (['section', 'h2'] as const)
  return (
    <Block className={styles['list']} aria-label={isBeside ? t('Оглавление') : undefined}>
      <header>
        <Title className={styles['title']}>{t(part.title)}</Title>
        <p>{t(part.about)}</p>
        {common && <p>{t('для {k}', { k: t(common) })}</p>}
      </header>
      {children}
      <ul>
        {pages.map((page) => (
          <li key={page.id}>
            <Row
              page={page}
              from={page.from === common ? undefined : page.from}
              isRead={isRead(state, page)}
              isShown={page === shown}
            />
          </li>
        ))}
      </ul>
    </Block>
  )
}

interface RowProps {
  page: ManualPage
  from: string | undefined
  isRead: boolean
  isShown: boolean
}
function Row({ page, from, isRead, isShown }: RowProps) {
  const { t } = useI18n()
  const picture = page.steps.find((step) => step.diagram)?.diagram
  return (
    <a className={styles['row']} {...toPage(page.id)} aria-current={isShown ? 'page' : undefined}>
      <i className={styles['thumb']}>
        {picture ? (
          <MiniBoard position={picture} size={40} className={styles['board']} />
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
