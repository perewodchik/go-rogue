import { useI18n } from '@tropa/i18n'
import { useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import { closeStudy } from '../../table/index.ts'
import { dragged } from './drag.ts'
import { type FrameProps, Title } from './FloatingWindow.tsx'
import styles from './Frame.module.css'
import { setStudyOptions, useStudyOptions } from './options.ts'
import { pull, sheetHeight } from './place.ts'
import { useOwnFocus, useRoom } from './use-room.ts'

/** Шторка на телефоне: за шапку меняют высоту, а сильно вниз закрывают. */
export function StudySheet({ title, onKeyDown, children }: FrameProps) {
  const { t } = useI18n()
  const room = useRoom()
  const share = useStudyOptions(({ sheet }) => sheet)
  const [moving, setMoving] = useState<{ height: number; drop: number } | null>(null)
  const place = useOwnFocus()
  useEscape(closeStudy)
  const settled = sheetHeight(share, room)
  const { height, drop } = moving ?? { height: settled, drop: 0 }
  const grip = dragged(() => ({
    onMove: (_, dy) => setMoving(pull(settled, dy, room)),
    onEnd(_, dy) {
      const { height, closes } = pull(settled, dy, room)
      if (closes) return closeStudy()
      if (dy) setStudyOptions({ sheet: height / room.height })
      setMoving(null)
    },
    onCancel: () => setMoving(null),
  }))
  return (
    <div className={styles['veil']} onClick={closeStudy}>
      <section
        ref={place}
        className={styles['sheet']}
        role="dialog"
        aria-modal
        aria-label={t('Разбор')}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={{ height, translate: `0 ${drop}px` }}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles['head']} data-grip onPointerDown={grip}>
          <Title title={title} />
        </header>
        {children}
      </section>
    </div>
  )
}
