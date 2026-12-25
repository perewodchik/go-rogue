// Оглавление одной части: её страницы и отметки о прочитанном.
import { MiniBoard } from '@tropa/board'
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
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
  /** Показать страницу справа. Нет: справа ничего нет, и нажатие сразу открывает. */
  onShow: ((page: ManualPage) => void) | undefined
  children?: ReactNode
}
export function PartList({ manual, part, state, shown, onShow, children }: PartListProps) {
  const { t } = useI18n()
  const pages = pagesOf(manual, part.pages)
  // Если сила у всех страниц одна, пишем её один раз в заголовке.
  const from = pages[0]?.from
  const common = pages.length > 1 && from && pages.every((page) => page.from === from) ? from : null
  return (
    <section
      className={cx(book['scroll'], book['above'], styles['list'])}
      style={{ '--rows': pages.length } as CSSProperties}
      data-scroll
    >
      <header>
        <h2 className={styles['title']}>{t(part.title)}</h2>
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
              onShow={onShow}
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
  isShown: boolean
  onShow: PartListProps['onShow']
}
/** Первое нажатие показывает страницу справа, второе открывает. Двойной щелчок это они же подряд. */
function Row({ page, from, isRead, isShown, onShow }: RowProps) {
  const { t } = useI18n()
  const { href, onClick } = toPage(page.id)
  const press = (event: MouseEvent) => {
    const isPlain = !event.ctrlKey && !event.metaKey && !event.shiftKey
    if (!onShow || isShown || !isPlain) return onClick(event)
    event.preventDefault()
    onShow(page)
  }
  const picture = page.steps.find((step) => step.diagram)?.diagram
  return (
    <a className={styles['row']} href={href} onClick={press} aria-current={isShown ? 'page' : undefined}>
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
