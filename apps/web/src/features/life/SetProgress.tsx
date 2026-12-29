// Сколько решено в сотне. at: сотня этой задачи, без него та, где вы сейчас.
import { useI18n } from '@tropa/i18n'
import { Meter } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import styles from './SetProgress.module.css'
import { nextLife, setOf, solvedIn } from './sets.ts'

export function SetProgress({ at }: { at?: number }) {
  const { t } = useI18n()
  const state = useSaved()
  const set = setOf(at ?? nextLife(state)?.n ?? 1)
  const solved = solvedIn(state, set)
  return (
    <div className={styles['progress']}>
      <Meter done={solved} of={set.length} />
      <b>{t('Решено {k} из {n}', { k: solved, n: set.length })}</b>
    </div>
  )
}
