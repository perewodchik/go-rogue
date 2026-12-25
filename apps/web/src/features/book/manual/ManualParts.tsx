// Общее у страницы учебника и памятки: заголовок, соседние страницы, переход к следующей.
import type { Manual, ManualPage } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import type { MouseEvent } from 'react'
import book from '../Book.module.css'
import { toPage } from '../links.ts'
import { flipFrom } from '../spread/flip.ts'
import styles from './ManualPage.module.css'
import { pagesOf } from './parts.ts'
import { chapterTurn, nextOf } from './chapter-turn.ts'

export interface ManualPageProps {
  manual: Manual
  page: ManualPage
}

export function Lead({ page, className }: { page: ManualPage; className?: string | undefined }) {
  const { t } = useI18n()
  return (
    <header className={cx(styles['lead'], className)}>
      <h1>{t(page.title)}</h1>
      <p>{t(page.lead)}</p>
      {page.from && page.part !== 'glance' && (
        <p className={cx(book['from'], styles['from'])}>{t('для {k}', { k: t(page.from) })}</p>
      )}
    </header>
  )
}

export function Near({ manual, page, className }: ManualPageProps & { className?: string }) {
  const { t } = useI18n()
  const near = pagesOf(manual, page.neighbours)
  return (
    <div className={cx(styles['near'], className)}>
      {near.length > 0 && <span>{t('Рядом:')}</span>}
      {near.map(({ id, title, lead }) => (
        <a key={id} {...toPage(id)}>
          {t(title)}
          <small>{t(lead)}</small>
        </a>
      ))}
    </div>
  )
}

/** К следующей странице, а с последней к оглавлению. */
export function NextPage({ manual, page, className }: ManualPageProps & { className?: string }) {
  const { t } = useI18n()
  const next = nextOf(manual, page)
  const { href } = toPage(next?.id)
  const turn = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    flipFrom(event.currentTarget, 1, chapterTurn(manual, page, 1))
  }
  return (
    <ButtonLink
      variant="primary"
      className={cx(styles['main'], styles['next'], className)}
      href={href}
      onClick={turn}
    >
      {next ? (
        <span>
          <small>{t('Следующая страница')}</small>
          {t(next.title)}
        </span>
      ) : (
        <span>{t('К оглавлению')}</span>
      )}
      {next && <Icon name="stepForward" />}
    </ButtonLink>
  )
}
