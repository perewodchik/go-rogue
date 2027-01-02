// Ходы рисунка в справочнике: стрелки по бокам доски и «Ход 1 из 3» под ней.
// Нажатие на доску показывает все ходы подряд.
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { MovePlayer } from './MovePlayer.ts'
import styles from './MoveArrows.module.css'

export function MoveArrows({ player }: { player: MovePlayer }) {
  const { t } = useI18n()
  const { at, count } = player.use()
  const [back, forward] = [t('Ход назад'), t('Ход вперёд')]
  return (
    <>
      <button
        type="button"
        className={cx(styles['arrow'], styles['back'])}
        aria-label={back}
        title={back}
        disabled={!at}
        onClick={() => void player.back()}
      >
        <Icon name="stepBack" />
      </button>
      <button
        type="button"
        className={cx(styles['arrow'], styles['forward'])}
        aria-label={forward}
        title={forward}
        disabled={at >= count}
        onClick={() => void player.forward()}
      >
        <Icon name="stepForward" />
      </button>
    </>
  )
}

export function MoveCount({ player }: { player: MovePlayer }) {
  const { t } = useI18n()
  const { at, count, isPass } = player.use()
  const position = { k: at, n: count }
  if (!at) return <small>{t('{n} ход|{n} хода|{n} ходов', { n: count })}</small>
  return <small>{isPass ? t('Ход {k} из {n}, пас', position) : t('Ход {k} из {n}', position)}</small>
}
