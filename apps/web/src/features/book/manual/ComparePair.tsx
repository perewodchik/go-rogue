import type { ManualPair, ManualStep } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { prefersCalm } from '../../../platform/index.ts'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import styles from './ComparePage.module.css'

type Verdict = 'good' | 'bad' | 'only'
interface Side {
  verdict: Verdict
  step: ManualStep
  player: MovePlayer
}
/** Сначала страница раскрывается, потом доски показывают ходы: одна, за ней другая. */
const PAUSE = 900

interface ComparePairProps {
  pair: ManualPair
  steps: ManualStep[]
  /** На экране только этот вопрос: он сам показывает ходы и слушает стрелки. */
  isAlone: boolean
  onEnd(by: 1 | -1): void
}
export function ComparePair({ pair, steps, isAlone, onEnd }: ComparePairProps) {
  const { t } = useI18n()
  const [sides] = useState(() => sidesOf(pair, steps))
  const active = useRef(sides[0]!.player)
  useMoveKeys(() => (isAlone ? active.current : null), isAlone ? onEnd : undefined)
  useEffect(() => {
    if (isAlone && !prefersCalm()) void showInTurn(sides)
    return () => sides.forEach(({ player }) => player.stop())
  }, [isAlone, sides])
  return (
    <section className={cx(styles['pair'], sides.length === 1 && styles['lone'])}>
      <header>
        <h2>{t(pair.title)}</h2>
        <p>{t(pair.ask)}</p>
      </header>
      {sides.map((side) => (
        <Card key={side.verdict} {...side} onTouch={() => (active.current = side.player)} />
      ))}
    </section>
  )
}

function sidesOf(pair: ManualPair, steps: ManualStep[]): Side[] {
  return (['good', 'bad', 'only'] as const).flatMap((verdict) => {
    const step = steps[pair[verdict] ?? -1]
    return step ? [{ verdict, step, player: new MovePlayer(step.diagram) }] : []
  })
}

async function showInTurn(sides: Side[]): Promise<void> {
  for (const { player } of sides) {
    await player.play(PAUSE)
    // Остановили посередине: дальше человек смотрит сам.
    if (player.at < player.count) return
  }
}

function Card({ verdict, step, player, onTouch }: Side & { onTouch(): void }) {
  const { t } = useI18n()
  const diagram = step.diagram!
  return (
    <div className={cx(styles['card'], styles[verdict])} onPointerDown={onTouch} onFocus={onTouch}>
      <DiagramBoard player={player} diagram={diagram} className={styles['board']} onClick={player.toggle} />
      <div className={styles['words']}>
        {verdict !== 'only' && (
          <em>
            <Icon name={verdict === 'good' ? 'tick' : 'close'} />
            {verdict === 'good' ? t('Так') : t('Не так')}
          </em>
        )}
        <b>{t(diagram.text)}</b>
        {[step.text, ...(step.more ?? [])].map(
          (part) => typeof part === 'string' && <p key={part}>{t(part)}</p>,
        )}
        <PlayerBar player={player} place="tiny" />
      </div>
    </div>
  )
}
