// Сколько решено в секции и откуда задача.
import type { LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Meter } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import styles from './SetProgress.module.css'
import { solvedIn } from './sets.ts'

interface ProgressProps {
  of: readonly LifeProblem[]
  /** Страница задачи на Sensei's Library. */
  source: string | undefined
}
export function Progress({ of: set, source }: ProgressProps) {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, set)
  return (
    <div className={styles['progress']}>
      <Meter done={solved} of={set.length} />
      <b>{t('Решено {k} из {n}', { k: solved, n: set.length })}</b>
      {source && (
        <a href={source} target="_blank" rel="noreferrer">
          Sensei’s Library
        </a>
      )}
    </div>
  )
}
