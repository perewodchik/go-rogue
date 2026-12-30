import { people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import type { Arena } from '../core/arena.ts'
import { useArenaState } from '../use-arena.ts'
import styles from './controls.module.css'
import { SpeedChoice } from './SpeedChoice.tsx'

/** Пока турнир идёт: какая партия, скорость, пауза. */
export function LiveControls({ arena }: { arena: Arena }) {
  const { t } = useI18n()
  const { status, number, total, pairing, size, speed } = useArenaState(arena)
  const isPaused = status === 'paused'
  return (
    <div className={styles['controls']}>
      <p className={styles['progress']}>
        <b>{t('Партия {k} из {all}', { k: number, all: total })}</b>
        {pairing && (
          <span>
            {t(people[pairing.black].name)} · {t(people[pairing.white].name)} · {size}×{size}
          </span>
        )}
      </p>
      <progress value={number - 1} max={total} aria-label={t('Сыграно партий')} />
      <SpeedChoice arena={arena} />
      {speed === 'fast' && !isPaused && (
        <p className={styles['note']}>{t('Ходы не показываем: на доске итог последней партии.')}</p>
      )}
      <div className={styles['pair']}>
        <Button variant="primary" onClick={isPaused ? arena.resume : arena.pause}>
          {isPaused ? t('Продолжить') : t('Пауза')}
        </Button>
        <Button onClick={arena.stop}>{t('Остановить')}</Button>
      </div>
    </div>
  )
}
