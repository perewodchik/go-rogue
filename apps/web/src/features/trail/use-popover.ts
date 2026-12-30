import { useEffect, useId, useRef, useState } from 'react'
import { useEscape } from '../../nav/index.ts'

const OUTSIDE = ['pointerdown', 'focusin'] as const

/** Окошко под своей кнопкой: закрывают щелчок мимо, Tab за край и Escape. */
export function usePopover() {
  const [isOpen, setIsOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEscape(
    isOpen
      ? () => {
          setIsOpen(false)
          opener.current?.focus()
        }
      : null,
  )
  useEffect(() => {
    if (!isOpen) return
    const onOutside = (event: Event) => {
      if (isAway(event, root.current!)) setIsOpen(false)
    }
    // И щелчок мимо, и Tab за край списка.
    for (const event of OUTSIDE) document.addEventListener(event, onOutside)
    return () => {
      for (const event of OUTSIDE) document.removeEventListener(event, onOutside)
    }
  }, [isOpen])
  const button = {
    ref: opener,
    type: 'button',
    'aria-haspopup': 'dialog',
    'aria-expanded': isOpen,
    'aria-controls': isOpen ? id : undefined,
    onClick: () => setIsOpen(!isOpen),
  } as const
  return { isOpen, setIsOpen, root, opener, id, button }
}

/** iPhone на касание кнопки отдаёт фокус всей странице. Это не уход: иначе нажатие откроет окошко снова. */
function isAway({ type, target }: Event, menu: HTMLElement): boolean {
  const place = target as Node
  return !menu.contains(place) && !(type === 'focusin' && place.contains(menu))
}
