// Абзацы и рисунки записки. Доска появляется, когда до неё долистали.
import { crop } from '@tropa/board'
import type { Diagram } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import styles from './NoteText.module.css'

/** isBeside: подпись и ходы стоят сбоку от доски, а не под ней. */
export function NoteBody({ parts, isBeside }: { parts: (string | Diagram)[]; isBeside?: boolean }) {
  const { t } = useI18n()
  /** Чьи ходы листают стрелки: рисунок, который трогали или до которого долистали. */
  const active = useRef<MovePlayer | null>(null)
  useMoveKeys(() => active.current)
  return (
    <div className={styles['body']}>
      {parts.map((part, i) =>
        typeof part === 'string' ? (
          <p key={i}>{t(part)}</p>
        ) : (
          <Figure
            key={i}
            diagram={part}
            isBeside={isBeside}
            onSeen={(player) => !active.current?.isRunning && (active.current = player)}
            onTouch={(player) => (active.current = player)}
          />
        ),
      )}
    </div>
  )
}

const BIG_FROM = 11
interface FigureProps {
  diagram: Diagram
  isBeside: boolean | undefined
  onSeen(player: MovePlayer): void
  onTouch(player: MovePlayer): void
}
function Figure({ diagram, isBeside, onSeen, onTouch }: FigureProps) {
  const { t } = useI18n()
  const place = useRef<HTMLElement>(null)
  const [player] = useState(() => new MovePlayer(diagram))
  const [isNear, setNear] = useState(false)
  const seen = useRef(onSeen)
  useEffect(() => {
    const root = place.current!.closest('main')
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return
        setNear(true)
        if (entry!.intersectionRatio > 0.6 && diagram.moves.length) seen.current(player)
      },
      { root, rootMargin: '200px 0px', threshold: [0, 0.65] },
    )
    watcher.observe(place.current!)
    return () => {
      watcher.disconnect()
      player.stop()
    }
  }, [diagram, player])
  const { x0, x1 } = crop(diagram)
  const isBig = x1 - x0 > BIG_FROM
  return (
    <figure
      ref={place}
      className={cx(styles['figure'], isBig && styles['big'])}
      onPointerDown={() => onTouch(player)}
      onFocus={() => onTouch(player)}
    >
      {isNear ? <DiagramBoard player={player} diagram={diagram} /> : <div className={styles['place']} />}
      <figcaption>
        <p>{t(diagram.text)}</p>
        {diagram.moves.length > 0 && <PlayerBar player={player} place={isBeside ? 'figure' : undefined} />}
      </figcaption>
    </figure>
  )
}
