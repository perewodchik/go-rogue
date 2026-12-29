// Десятка под заданием: видно, где вы и что решено, и по номерам ходят в любую сторону.
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import styles from './TenRow.module.css'
import { type LifeMark, markOf, slotsOf, tenOf } from './tens.ts'

export function useMarkText(): (mark: LifeMark) => string {
  const { t } = useI18n()
  return (mark) =>
    mark === 'clean' ? t('решена с первого раза') : mark ? t('решена не сразу') : t('не решена')
}

export function TenRow({ at, onPick }: { at: number; onPick(n: number): void }) {
  const { t } = useI18n()
  const state = useSaved()
  const markText = useMarkText()
  return (
    <nav className={styles['row']} aria-label={t('Задачи этой десятки')}>
      {slotsOf(tenOf(at)).map(({ n, problem }) => {
        if (!problem)
          return (
            <span key={n} role="img" aria-label={t('Задачи {n} пока нет', { n })}>
              {n}
            </span>
          )
        const mark = markOf(state, problem)
        return (
          <button
            key={n}
            type="button"
            className={cx(mark && styles[mark])}
            aria-current={n === at || undefined}
            aria-label={`${t('Задача {n}', { n })}, ${markText(mark)}`}
            onClick={() => n !== at && onPick(n)}
          >
            {n}
          </button>
        )
      })}
    </nav>
  )
}
