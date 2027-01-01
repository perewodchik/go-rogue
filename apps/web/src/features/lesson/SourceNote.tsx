// Ссылка или текстовая подпись первоисточника внизу листа урока и задачи.
import { useI18n } from '@tropa/i18n'
import { Fragment } from 'react'
import styles from './lesson.module.css'

const SL_SLUG = /^[A-Za-z0-9/%_-]+$/
const SL = 'https://senseis.xmp.net/?'
/** У уроков записано имя статьи, у задач полный адрес: дальше идёт только имя. */
const nameOf = (source: string) => (source.startsWith(SL) ? source.slice(SL.length) : source)

/** Читаемое название статьи Sensei's Library: L1Group -> L1 Group, 21Point -> 2-1 Point. */
export function spacedSource(name: string): string {
  return decodeURIComponent(name)
    .replace(/^(\d)(\d)/, '$1-$2 ')
    .replace(/([a-z])(?=[A-Z0-9])/g, '$1 ')
    .replace(/([0-9])(?=[A-Z])/g, '$1 ')
    .replace(/ A(?=[A-Z])/, ' A ')
}

export function SourceNote({ sources }: { sources: readonly string[] }) {
  const { t } = useI18n()
  if (!sources.length) return null
  const label = sources.length > 1 ? t('Источники:') : t('Источник:')
  return (
    <p className={styles['sources']}>
      <span>{label}</span>{' '}
      {sources.map(nameOf).map((item, i) => (
        <Fragment key={item}>
          {i > 0 && ', '}
          {SL_SLUG.test(item) ? (
            <a href={SL + item} target="_blank" rel="noreferrer">
              {spacedSource(item)}
            </a>
          ) : (
            t(item)
          )}
        </Fragment>
      ))}
    </p>
  )
}
