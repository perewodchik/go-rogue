import type { KeyboardEvent } from 'react'

/** Стрелки ходят по соседним кнопкам одного ряда и сразу выбирают. */
export function moveByArrows(event: KeyboardEvent<HTMLElement>): void {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
  if (!step) return
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')]
  const at = buttons.indexOf(event.target as HTMLButtonElement)
  if (at < 0) return
  const next = buttons[(at + step + buttons.length) % buttons.length]!
  event.preventDefault()
  // Доска рядом тоже слушает стрелки.
  event.stopPropagation()
  next.focus()
  next.click()
}
