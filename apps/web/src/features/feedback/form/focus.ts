import { useLayoutEffect } from 'react'
import { useForm } from '../core/window.ts'

export const TEXT = 'feedback-text'
const field = () => document.getElementById(TEXT) as HTMLTextAreaElement | null

export const focusText = (): void => field()?.focus({ preventScroll: true })
export function focusEnd(): void {
  const text = field()
  focusText()
  text?.setSelectionRange(text.value.length, text.value.length)
}

/** Когда человек сам последний раз что-то нажал. */
let acted = 0
export const noteAct = (): void => {
  acted = Date.now()
}
const RECENT = 400
/** Урок и партия ставят фокус на свои кнопки, когда меняется шаг. Пока человек пишет, поле его не отдаёт. */
export function keepFocus(next: EventTarget | null): void {
  const isStolen = next instanceof Element && !next.closest('[data-noshot]') && Date.now() - acted >= RECENT
  if (!isStolen) return
  queueMicrotask(() => {
    if (useForm.getState().isOpen) focusText()
  })
}

/** Форма закрылась: фокус туда, где он был. */
export function useFocusBack(): void {
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const { keys } = document.body.dataset
    focusEnd()
    addEventListener('pointerdown', noteAct, true)
    return () => {
      removeEventListener('pointerdown', noteAct, true)
      // Человек печатал в форме, а не играл с клавиатуры: рамка вокруг доски не нужна.
      if (keys === undefined) delete document.body.dataset['keys']
      noteAct()
      if (before?.isConnected && before !== document.body) before.focus({ preventScroll: true })
      else (document.activeElement as HTMLElement | null)?.blur()
    }
  }, [])
}
