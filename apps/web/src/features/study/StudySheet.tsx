import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import { closeStudy } from '../../table/index.ts'
import { dragged } from './drag.ts'
import { CloseKey, type FrameProps, headOf, Title } from './FloatingWindow.tsx'
import styles from './Frame.module.css'
import { letsGo, sheetLayout, sheetShift } from './place.ts'
import { useOwnFocus, useRoom } from './use-room.ts'

/** Шторка на телефоне: ровно по содержимому. Вниз её смахивают, ветки при этом остаются. */
export function StudySheet({ title, ratio, onKeyDown, body }: FrameProps) {
  const { t } = useI18n()
  const room = useRoom()
  const [shift, setShift] = useState<number | null>(null)
  const sheet = useOwnFocus()
  useEscape(shift === null ? closeStudy : () => {})
  const layout = sheetLayout(room, ratio)
  const { height } = layout.box
  const grip = dragged(() => ({
    onMove: (_, dy) => setShift(sheetShift(dy)),
    onEnd(_, dy, speed) {
      if (!letsGo(dy, speed, height)) return setShift(null)
      // Доезжает вниз, и только потом пропадает.
      setShift(null)
      const leaving = sheet.current!.animate([{ translate: `0 ${dy}px` }, { translate: '0 100%' }], {
        ...{ duration: 160, easing: 'ease-in', fill: 'forwards' },
      })
      leaving.onfinish = closeStudy
    },
    onCancel: () => setShift(null),
  }))
  return (
    <div className={styles['veil']} onClick={closeStudy}>
      <section
        ref={sheet}
        className={cx(styles['sheet'], shift !== null && styles['held'])}
        role="dialog"
        aria-modal
        aria-label={t('Анализ')}
        aria-description={title}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={{
          height: `calc(${height}px + var(--home))`,
          translate: `0 ${shift ?? 0}px`,
          ...headOf(layout.parts.head),
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles['head']} data-grip onPointerDown={grip}>
          <Title />
          <CloseKey />
        </header>
        {body(layout)}
      </section>
    </div>
  )
}
