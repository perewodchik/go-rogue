// Сколько решено: в сотне, секции или во всём сборнике.
import type { LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Meter } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import styles from './SetProgress.module.css'
import { solvedIn } from './sets.ts'

export function Progress({ of: set }: { of: readonly LifeProblem[] }) {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, set)
  return (
    <div className={styles['progress']}>
      <Meter done={solved} of={set.length} />
      <b>{t('Решено {k} из {n}', { k: solved, n: set.length })}</b>
    </div>
  )
}
