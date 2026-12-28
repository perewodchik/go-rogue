import { districts, problemCounts } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { Row } from './Row.tsx'
import styles from './Tiles.module.css'

/** Старые сборники. Откроются не скоро, но видно, что впереди. */
export function Collections() {
  const { t } = useI18n()
  const books = [
    [t('Гокё Сюмё'), problemCounts['классика: Гокё Сюмё']!],
    [t('Сюаньсюань цицзин'), problemCounts['классика: Сюаньсюань цицзин']!],
    [t('Хацуёрон'), problemCounts['классика: Хацуёрон']!],
  ] as const
  const d = t(districts.find(({ id }) => id === 'salon')!.name)
  return (
    <Row
      title={t('Старые сборники')}
      about={t('Откроются в районе «{d}»: они рассчитаны на первый дан.', { d })}
    >
      <ul className={styles['tiles']}>
        {books.map(([name, n]) => (
          <li key={name} className={cx(styles['tile'], styles['plain'])}>
            <span>
              <b>{name}</b>
              <small>{t('{n} задача|{n} задачи|{n} задач', { n })}</small>
            </span>
          </li>
        ))}
      </ul>
    </Row>
  )
}
