// Общее у страницы учебника и памятки: заголовок, соседние страницы, переход к следующей.
import type { Manual, ManualPage } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { BackLink } from '../BackLink.tsx'
import book from '../Book.module.css'
import { toPage } from '../links.ts'
import styles from './ManualPage.module.css'

export interface ManualPageProps {
  manual: Manual
  page: ManualPage
}
const pagesOf = ({ pages }: Manual, ids: string[]): ManualPage[] =>
  ids.flatMap((id) => pages.find((page) => page.id === id) ?? [])

export function Lead({ manual, page, className }: ManualPageProps & { className?: string }) {
  const { t } = useI18n()
  const part = manual.parts.find(({ id }) => id === page.part)!
  const neighbours = pagesOf(manual, part.pages)
  return (
    <header className={cx(styles['lead'], className)}>
      <div className={cx(book['top'], styles['top'])}>
        <BackLink {...toPage()}>{t('Оглавление')}</BackLink>
        <span className={styles['where']}>
          {t(part.title)}
          <small>{t('{k} из {n}', { k: neighbours.indexOf(page) + 1, n: neighbours.length })}</small>
        </span>
      </div>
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
      {near.map(({ id, title }) => (
        <a key={id} {...toPage(id)}>
          {t(title)}
        </a>
      ))}
    </div>
  )
}

/** К следующей странице, а с последней к оглавлению. */
export function NextPage({ manual, page, className }: ManualPageProps & { className?: string }) {
  const { t } = useI18n()
  const all = pagesOf(
    manual,
    manual.parts.flatMap(({ pages }) => pages),
  )
  const next = all[all.indexOf(page) + 1]
  return (
    <ButtonLink
      variant="primary"
      className={cx(styles['main'], styles['next'], className)}
      {...toPage(next?.id)}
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
