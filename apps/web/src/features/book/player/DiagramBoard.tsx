import type { Diagram } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { PlainBoard } from '../../../table/index.ts'
import type { MovePlayer } from './MovePlayer.ts'
import styles from './Player.module.css'

interface DiagramBoardProps {
  player: MovePlayer
  diagram: Diagram
  className?: string
  /** Только место под доску: её меряют, а не показывают. */
  isSketch?: boolean | undefined
  onClick?(): void
}
/** Доска с рисунком. Ходы на ней показывает проигрыватель. */
export function DiagramBoard({ player, diagram, className, isSketch, onClick }: DiagramBoardProps) {
  const { t } = useI18n()
  return (
    <div role="img" aria-label={t(diagram.text)} className={cx(styles['board'], className)} onClick={onClick}>
      {!isSketch && <PlainBoard ref={player.attach} className={styles['canvas']} />}
    </div>
  )
}
