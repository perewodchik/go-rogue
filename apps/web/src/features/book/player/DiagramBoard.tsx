import { crop } from '@tropa/board'
import { type Diagram, toMove } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { marksOf, PlainBoard, StudyButton, studyOf } from '../../../table/index.ts'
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
  const study = () => {
    player.stop()
    const { size, black, white, moves } = diagram
    return studyOf({
      ...{ title: t(diagram.text), setup: { size, black, white }, moves: moves.map(toMove) },
      ...{ at: player.at, view: crop(diagram), marks: marksOf(diagram), help: 'full' },
    })
  }
  return (
    <div className={cx(styles['board'], className)} onClick={onClick}>
      <div role="img" aria-label={t(diagram.text)} className={styles['canvas']}>
        {!isSketch && <PlainBoard ref={player.attach} className={styles['canvas']} />}
      </div>
      {!isSketch && <StudyButton study={study} />}
    </div>
  )
}
