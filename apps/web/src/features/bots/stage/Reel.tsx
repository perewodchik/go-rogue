import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import styles from './controls.module.css'

interface ReelProps {
  at: number
  count: number
  onTurn(at: number): void
  onClose(): void
}
/** Листает запись по ходам. */
export function Reel({ at, count, onTurn, onClose }: ReelProps) {
  const { t } = useI18n()
  const steps: [string, string, number][] = [
    ['«', t('К началу'), 0],
    ['‹', t('Ход назад'), at - 1],
    ['›', t('Ход вперёд'), at + 1],
    ['»', t('К концу'), count],
  ]
  return (
    <div className={styles['controls']}>
      <p className={styles['progress']}>
        <b>{t('Ход {k} из {all}', { k: at, all: count })}</b>
      </p>
      <input
        className={styles['reel']}
        type="range"
        min={0}
        max={count}
        value={at}
        aria-label={t('Ход')}
        onChange={({ target }) => onTurn(Number(target.value))}
      />
      <div className={styles['steps']}>
        {steps.map(([sign, name, to]) => (
          <Button key={sign} aria-label={name} disabled={to < 0 || to > count} onClick={() => onTurn(to)}>
            {sign}
          </Button>
        ))}
      </div>
      <Button wide onClick={onClose}>
        {t('Закрыть запись')}
      </Button>
    </div>
  )
}
