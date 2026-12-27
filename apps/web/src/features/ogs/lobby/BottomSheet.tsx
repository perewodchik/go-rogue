// Лист снизу: на узком окне карточка партии выезжает поверх списка, а список остаётся на месте.
import { useI18n } from '@tropa/i18n'
import { type ReactNode, type TouchEvent, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useBack, useEscape } from '../../../nav/index.ts'
import { useKeyboardRoom } from '../../../table/index.ts'
import styles from './BottomSheet.module.css'

const SWIPE_FROM = 10
const SWIPE_CLOSES = 80

/** Тянем вниз. Если лист прокручен, сначала он листается к началу. */
function useSwipeDown(onClose: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState(0)
  return {
    drag,
    on: {
      onTouchStart({ touches, currentTarget }: TouchEvent) {
        const touch = touches[0]
        const canDrag = touch && touches.length === 1 && currentTarget.scrollTop <= 0
        start.current = canDrag ? { x: touch.clientX, y: touch.clientY } : null
      },
      onTouchMove({ touches }: TouchEvent) {
        const touch = touches[0]
        if (!start.current || !touch) return
        const dx = Math.abs(touch.clientX - start.current.x)
        const dy = touch.clientY - start.current.y
        if (drag || (dy > SWIPE_FROM && dy > dx)) setDrag(Math.max(0, dy))
        // Повели вверх или вбок: это прокрутка.
        else if (Math.max(dx, -dy) > SWIPE_FROM) start.current = null
      },
      onTouchEnd() {
        if (drag > SWIPE_CLOSES) onClose()
        setDrag(0)
      },
      onTouchCancel: () => setDrag(0),
    },
  }
}

interface BottomSheetProps {
  label: string
  /** Закрытый лист только спрятан: всё, что в нём набрали, остаётся. */
  isOpen: boolean
  onClose(): void
  children: ReactNode
}
export function BottomSheet({ label, isOpen, onClose, children }: BottomSheetProps) {
  const { t } = useI18n()
  const sheet = useRef<HTMLDivElement>(null)
  const { drag, on } = useSwipeDown(onClose)
  const veil = useKeyboardRoom()
  useEscape(isOpen ? onClose : null)
  useBack(isOpen ? onClose : null)
  useEffect(() => {
    if (!isOpen) return
    const before = document.activeElement as HTMLElement | null
    sheet.current!.scrollTop = 0
    sheet.current!.focus({ preventScroll: true })
    return () => before?.focus({ preventScroll: true })
  }, [isOpen])
  return createPortal(
    <div ref={veil} className={styles['veil']} hidden={!isOpen} onClick={onClose}>
      <div
        ref={sheet}
        className={styles['sheet']}
        role="dialog"
        aria-modal
        aria-label={label}
        tabIndex={-1}
        style={drag ? { translate: `0 ${drag}px` } : undefined}
        onClick={(event) => event.stopPropagation()}
        {...on}
      >
        <button type="button" className={styles['handle']} aria-label={t('Закрыть')} onClick={onClose} />
        {children}
      </div>
    </div>,
    document.body,
  )
}
