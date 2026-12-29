// Справа от имени: номер задачи и шаг к соседней, а после нескольких ошибок на их месте помощь.
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import styles from './Corner.module.css'
import { neighborsOf } from './sets.ts'

export type Help = 'hint' | 'show'

interface CornerProps {
  n: number
  help: Help | null
  onHelp(help: Help): void
  onPick(n: number): void
}
export function Corner({ n, help, onHelp, onPick }: CornerProps) {
  const { t } = useI18n()
  if (help)
    return (
      <button type="button" className={styles['help']} onClick={() => onHelp(help)}>
        <Icon name="play" />
        {help === 'hint' ? t('Подсказка') : t('Показать решение')}
      </button>
    )
  const { before, after } = neighborsOf(n)
  const step = (to: number | null, label: string, icon: 'stepBack' | 'stepForward') => (
    <button type="button" aria-label={label} disabled={!to} onClick={() => to && onPick(to)}>
      <Icon name={icon} />
    </button>
  )
  return (
    <div className={styles['number']}>
      {step(before, t('Предыдущая задача'), 'stepBack')}
      <span>{t('Задача {n}', { n })}</span>
      {step(after, t('Следующая задача'), 'stepForward')}
    </div>
  )
}
