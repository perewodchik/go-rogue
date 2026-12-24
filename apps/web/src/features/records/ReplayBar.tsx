import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { useStore } from 'zustand'
import type { ReplayPlayer } from './player.ts'
import styles from './ReplayBar.module.css'

/** Какой ход, ползунок и четыре кнопки. */
export function ReplayBar({ player }: { player: ReplayPlayer }) {
  const { t } = useI18n()
  const { at } = useStore(player.state)
  const { count: all } = player
  const last = player.replay.moves[at - 1]
  const go = (to: number) => void player.go(to)
  const steps: [string, string, number][] = [
    ['«', t('К началу'), 0],
    ['‹', t('Ход назад'), at - 1],
    ['›', t('Ход вперёд'), at + 1],
    ['»', t('К концу'), all],
  ]
  return (
    <div className={styles['reel']}>
      <p>
        {last && !last.point
          ? t('Ход {k} из {all}, пас', { k: at, all })
          : t('Ход {k} из {all}', { k: at, all })}
      </p>
      <input
        type="range"
        min={0}
        max={all}
        value={at}
        aria-label={t('Ход')}
        style={{ '--done': `${all ? (at / all) * 100 : 0}%` } as CSSProperties}
        onChange={(event) => go(Number(event.target.value))}
      />
      <div className={styles['steps']}>
        {steps.map(([sign, name, to]) => (
          <Button key={sign} aria-label={name} onClick={() => go(to)}>
            {sign}
          </Button>
        ))}
      </div>
    </div>
  )
}
