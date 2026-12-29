import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { type KeyboardEvent, type ReactNode, useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import { closeStudy } from '../../table/index.ts'
import { dragged } from './drag.ts'
import styles from './Frame.module.css'
import { setStudyOptions, useStudyOptions } from './options.ts'
import { type Box, type Edge, EDGES, firstBox, fit, stretch } from './place.ts'
import { useOwnFocus, useRoom } from './use-room.ts'

export interface FrameProps {
  title: string
  onKeyDown(event: KeyboardEvent): void
  children: ReactNode
}

/** Окно на компьютере: тянут за шапку, размер меняют за любой край. Страница под ним работает. */
export function FloatingWindow({ title, onKeyDown, children }: FrameProps) {
  const { t } = useI18n()
  const room = useRoom()
  const saved = useStudyOptions(({ box }) => box)
  const [moving, setMoving] = useState<Box | null>(null)
  const place = useOwnFocus()
  useEscape(closeStudy)
  const box = fit(moving ?? saved ?? firstBox(room), room)
  const drag = (to: (dx: number, dy: number) => Box) =>
    dragged(() => ({
      onMove: (dx, dy) => setMoving(to(dx, dy)),
      onEnd(dx, dy) {
        setStudyOptions({ box: to(dx, dy) })
        setMoving(null)
      },
      onCancel: () => setMoving(null),
    }))
  const move = drag((dx, dy) => fit({ ...box, x: box.x + dx, y: box.y + dy }, room))
  const pull = (edge: Edge) => drag((dx, dy) => stretch(box, edge, dx, dy, room))
  return (
    <section
      ref={place}
      className={styles['window']}
      role="dialog"
      aria-label={t('Разбор')}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      <header className={styles['head']} data-grip onPointerDown={move}>
        <Title title={title} />
      </header>
      {children}
      {EDGES.map((edge) => (
        <i key={edge} className={styles['edge']} data-edge={edge} onPointerDown={pull(edge)} />
      ))}
    </section>
  )
}

export function Title({ title }: { title: string }) {
  const { t } = useI18n()
  return (
    <>
      <h2>
        {t('Разбор')} <small>{title}</small>
      </h2>
      <button type="button" aria-label={t('Закрыть')} title={t('Закрыть')} onClick={closeStudy}>
        <Icon name="close" />
      </button>
    </>
  )
}
