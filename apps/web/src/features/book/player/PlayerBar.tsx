import { useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName } from '@tropa/ui'
import type { MovePlayer } from './MovePlayer.ts'
import styles from './Player.module.css'

export interface PlayerBarProps {
  player: MovePlayer
  /** Под рисунком учебника, во всю доску черновика, рядом с рисунком записки, под карточкой памятки. */
  place?: 'page' | 'side' | 'figure' | 'tiny'
}
/** Полоса под доской: по ходам вперёд и назад, показ, номера. */
export function PlayerBar({ player, place }: PlayerBarProps) {
  const { t } = useI18n()
  const { at, count, isPass, withNumbers } = player.use()
  const step = (name: IconName, label: string, disabled: boolean, onClick: () => void) => (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Icon name={name} />
    </button>
  )
  const total = count ? t('{n} ход|{n} хода|{n} ходов', { n: count }) : ''
  const position = { k: at, n: count }
  const where = isPass ? t('Ход {k} из {n}, пас', position) : t('Ход {k} из {n}', position)
  return (
    <div
      className={cx(
        styles['bar'],
        place && styles[place],
        !count && styles['empty'],
        count === 1 && styles['single'],
      )}
      role="group"
      aria-label={t('Ходы на доске')}
    >
      <div className={styles['reel']}>
        {step('toStart', t('В начало'), !at, () => player.jump(0))}
        {step('stepBack', t('Ход назад'), !at, () => void player.back())}
        <span>{at ? where : total}</span>
        {step('stepForward', t('Ход вперёд'), at >= count, () => void player.forward())}
        {step('toEnd', t('В конец'), at >= count, () => player.jump(count))}
      </div>
      <RunButton player={player} />
      <button
        type="button"
        className={styles['numbers']}
        aria-label={t('Номера ходов')}
        title={t('Номера ходов')}
        aria-pressed={withNumbers}
        onClick={player.toggleNumbers}
      >
        <Icon name="numbers" />
      </button>
    </div>
  )
}

function RunButton({ player }: PlayerBarProps) {
  const { t } = useI18n()
  const { at, count, isRunning } = player.use()
  const [icon, label] = isRunning
    ? (['pause', t('Пауза')] as const)
    : count && at >= count
      ? (['replay', t('Повторить')] as const)
      : (['play', t('Показать')] as const)
  return (
    <button type="button" className={styles['run']} aria-label={label} onClick={player.toggle}>
      <Icon name={icon} />
      <b>{label}</b>
    </button>
  )
}
