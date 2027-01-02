// Карточка, которая открывается под камнем.
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { prefersCalm } from '../../platform/index.ts'
import { type Frame } from './layout/frame.ts'
import { clamp, type Point } from './layout/geometry.ts'
import { spot } from './spot.ts'
import styles from './StepCard.module.css'

export interface CardAction {
  label: string
  run(): void
}
export function StepCard(props: {
  /** Середина камня и его радиус. */
  at: Point & { r: number }
  frame: Frame
  action?: CardAction | null
  links?: CardAction[]
  /** Справочник по теме шага: значок в углу. Непрочитанный зовёт цветом. */
  book?: (CardAction & { isRead: boolean }) | undefined
  children: ReactNode
}) {
  const { at, frame, action, links = [], book, children } = props
  const card = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    card.current!.querySelector<HTMLElement>('[data-main]')?.focus({ preventScroll: true })
    setShift(shiftInside(card.current!.offsetWidth, frame.center + at.x, frame))
    showWhole(card.current!, frame)
  }, [at.x, frame])
  const place = spot({ x: at.x + shift, y: at.y + at.r + 20 })
  return (
    <div
      ref={card}
      role="dialog"
      className={cx(styles['card'], book && styles['titled'])}
      style={{ ...place, '--tail': `${clamp(-shift, -130, 130)}px` } as CSSProperties}
    >
      {children}
      {action && (
        <Button variant="primary" wide data-main onClick={action.run}>
          {action.label}
        </Button>
      )}
      {book && (
        <button
          type="button"
          className={cx(styles['book'], book.isRead && styles['read'])}
          aria-label={book.label}
          title={book.label}
          onClick={book.run}
        >
          <Icon name="book" />
        </button>
      )}
      {links.length > 0 && (
        <div className={styles['links']}>
          {links.map(({ label, run }) => (
            <button key={label} type="button" onClick={run}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Насколько отодвинуть карточку, чтобы она не ушла под колонку или за край. */
function shiftInside(width: number, x: number, { page, left, right }: Frame): number {
  const low = left ? left + 4 : 12
  const high = page - (right ? right + 4 : 12)
  return Math.max(low - x + width / 2, 0) - Math.max(x + width / 2 - high, 0)
}
/** Карточка ниже края экрана: прокрутить, чтобы была видна целиком. */
function showWhole(card: HTMLElement, { phone }: Frame): void {
  const bottom = card.offsetParent!.getBoundingClientRect().top + card.offsetTop + card.offsetHeight
  const limit = innerHeight - (phone ? 146 : 30)
  if (bottom > limit)
    card.closest('main')!.scrollBy({ top: bottom - limit, behavior: prefersCalm() ? 'auto' : 'smooth' })
}
