// Сколько решено. Полоска про серию, до её конца близко, а весь сборник строкой ниже. at: серия этой задачи.
import { useI18n } from '@tropa/i18n'
import { Meter } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import styles from './SetProgress.module.css'
import { lifeCount, nextLife, rangeOf, setOf, sets, solvedIn } from './sets.ts'

export function SetProgress({ at }: { at?: number }) {
  const { t } = useI18n()
  const state = useSaved()
  const n = at ?? nextLife(state)?.n
  const all = solvedIn(state, sets.flat())
  const total = t('Решено {k} из {n}', { k: all, n: lifeCount })
  if (!n)
    return (
      <div className={styles['progress']}>
        <Meter done={all} of={lifeCount} />
        <b>{total}</b>
      </div>
    )
  const set = setOf(n)
  const solved = solvedIn(state, set)
  return (
    <div className={styles['progress']}>
      <Meter done={solved} of={set.length} />
      <b>{t('Серия {a}–{b}: {k} из {n}', { ...rangeOf(set), k: solved, n: set.length })}</b>
      {all > 0 && <small>{total}</small>}
    </div>
  )
}
