import { useI18n } from '@tropa/i18n'
import { Icon, type IconName } from '@tropa/ui'
import type { PlayOn } from './play-on.ts'
import styles from './lesson.module.css'

/** Под «Верно!»: отмотать ходы и поставить другие. */
export function PlayOnBar({ game }: { game: PlayOn }) {
  const { t } = useI18n()
  const { moves, at } = game.use()
  const count = moves.length
  const step = (name: IconName, label: string, to: number, isOff: boolean) => (
    <button type="button" aria-label={label} title={label} disabled={isOff} onClick={() => game.goTo(to)}>
      <Icon name={name} />
    </button>
  )
  return (
    <div className={styles['on']}>
      <p>{t('Можно играть дальше за обе стороны')}</p>
      <div role="group" aria-label={t('Ходы на доске')}>
        {step('toStart', t('В начало'), 0, !at)}
        {step('stepBack', t('Ход назад'), at - 1, !at)}
        <span>{t('Ход {k} из {n}', { k: at, n: count })}</span>
        {step('stepForward', t('Ход вперёд'), at + 1, at >= count)}
        {step('toEnd', t('В конец'), count, at >= count)}
      </div>
    </div>
  )
}
