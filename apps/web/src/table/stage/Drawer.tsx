import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { type ReactNode, type TouchEvent, useEffect, useRef, useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import { useKeyboardRoom } from '../use-keyboard-room.ts'
import styles from './Drawer.module.css'

const SWIPE_FROM = 10
const SWIPE_CLOSES = 72

function useSwipe(onClose: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState(0)
  return {
    drag,
    on: {
      onTouchStart({ touches }: TouchEvent) {
        const touch = touches[0]
        start.current = touch ? { x: touch.clientX, y: touch.clientY } : null
      },
      onTouchMove({ touches }: TouchEvent) {
        const touch = touches[0]
        if (!start.current || !touch) return
        const dx = touch.clientX - start.current.x
        const dy = Math.abs(touch.clientY - start.current.y)
        if (drag || (dx > SWIPE_FROM && dx > dy)) setDrag(Math.max(0, dx))
      },
      onTouchEnd() {
        if (drag > SWIPE_CLOSES) onClose()
        setDrag(0)
      },
    },
  }
}

/** Шторка справа. Закрывается крестиком, щелчком мимо, Esc и смахиванием. */
export function Drawer({
  title,
  onClose,
  children,
}: {
  title: string
  onClose(): void
  children: ReactNode
}) {
  const { t } = useI18n()
  const drawer = useRef<HTMLElement>(null)
  const { drag, on } = useSwipe(onClose)
  const veil = useKeyboardRoom()
  useEscape(onClose)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    drawer.current!.focus({ preventScroll: true })
    return () => before?.focus({ preventScroll: true })
  }, [])
  return (
    <div ref={veil} className={styles['veil']} onClick={onClose}>
      <aside
        ref={drawer}
        className={styles['drawer']}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        style={drag ? { translate: `${drag}px 0` } : undefined}
        onClick={(event) => event.stopPropagation()}
        {...on}
      >
        <header>
          <h2>{title}</h2>
          <button type="button" aria-label={t('Закрыть')} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </aside>
    </div>
  )
}
