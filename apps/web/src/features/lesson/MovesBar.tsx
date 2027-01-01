import { useI18n } from '@tropa/i18n'
import { Icon, type IconName } from '@tropa/ui'
import type { ReactNode } from 'react'
import type { PlayOn } from './play-on.ts'
import styles from './lesson.module.css'

interface MovesBarProps {
  at: number
  count: number
  /** Идёт показ: кнопки на местах, но не нажимаются. */
  isBusy?: boolean
  /** Кнопки «В начало» и «В конец». */
  hasEnds?: boolean
  onGo(to: number): void
  children: ReactNode
}
/** Ходы на доске назад и вперёд, одной строкой. */
export function MovesBar({ at, count, isBusy = false, hasEnds, onGo, children }: MovesBarProps) {
  const { t } = useI18n()
  const step = (name: IconName, label: string, to: number, isOff: boolean) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={isBusy || isOff}
      onClick={() => onGo(to)}
    >
      <Icon name={name} />
    </button>
  )
  return (
    <div className={styles['on']} role="group" aria-label={t('Ходы на доске')}>
      {hasEnds && step('toStart', t('В начало'), 0, !at)}
      {step('stepBack', t('Ход назад'), at - 1, !at)}
      {children}
      {step('stepForward', t('Ход вперёд'), at + 1, at >= count)}
      {hasEnds && step('toEnd', t('В конец'), count, at >= count)}
    </div>
  )
}

/** Под «Верно!»: отмотать ходы и поставить другие. */
export function PlayOnBar({ game }: { game: PlayOn }) {
  const { t } = useI18n()
  const { moves, at } = game.use()
  return (
    <MovesBar at={at} count={moves.length} hasEnds onGo={game.goTo}>
      <span>{t('Ход {k} из {n}', { k: at, n: moves.length })}</span>
    </MovesBar>
  )
}
