// Справа от имени: номер задачи и шаг к соседней, а после нескольких ошибок на их месте помощь.
import type { LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './Corner.module.css'
import { neighborsOf } from './sets.ts'

export type Help = 'hint' | 'show'

interface CornerProps {
  help: Help | null
  onHelp(help: Help): void
  /** Что стоит здесь, пока помощь не нужна. */
  children: ReactNode
}
export function Corner({ help, onHelp, children }: CornerProps) {
  const { t } = useI18n()
  if (!help) return children
  return (
    <button type="button" className={styles['help']} onClick={() => onHelp(help)}>
      <Icon name="play" />
      {help === 'hint' ? t('Подсказка') : t('Показать решение')}
    </button>
  )
}

interface ProblemNumberProps {
  problem: LifeProblem
  onPick(problem: LifeProblem): void
}
export function ProblemNumber({ problem, onPick }: ProblemNumberProps) {
  const { t } = useI18n()
  const { before, after } = neighborsOf(problem)
  const step = (to: LifeProblem | null, label: string, icon: 'stepBack' | 'stepForward') => (
    <button type="button" aria-label={label} disabled={!to} onClick={() => to && onPick(to)}>
      <Icon name={icon} />
    </button>
  )
  return (
    <div className={styles['number']}>
      {step(before, t('Предыдущая задача'), 'stepBack')}
      <span>{t('Задача {n}', { n: problem.n })}</span>
      {step(after, t('Следующая задача'), 'stepForward')}
    </div>
  )
}

/** Какая по счёту задача практики: здесь к соседней не перейти. */
export const PracticeNumber = ({ at, all }: { at: number; all: number }) => {
  const { t } = useI18n()
  return (
    <div className={styles['number']}>
      <span className={styles['count']}>{t('{a} из {n}', { a: at, n: all })}</span>
    </div>
  )
}
