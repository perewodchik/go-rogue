import { type RefObject, useEffect, useRef } from 'react'

/** Панели браузера ниже, клавиатура выше. */
const KEYBOARD = 120

/**
 * Клавиатура телефона закрывает низ страницы, а айфон ещё и сдвигает её вверх. Шторка занимает
 * ровно то, что видно, поэтому заголовок и строка ответа остаются на экране.
 */
export function useKeyboardRoom(): RefObject<HTMLDivElement | null> {
  const veil = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const view = visualViewport
    if (!view) return
    const fit = () => {
      const { style, dataset } = veil.current!
      const isKeyboard = innerHeight - view.height > KEYBOARD && view.scale < 1.05
      if (isKeyboard) dataset['keyboard'] = ''
      else delete dataset['keyboard']
      style.inset = isKeyboard ? `${Math.round(view.offsetTop)}px 0 auto` : ''
      style.height = isKeyboard ? `${Math.round(view.height)}px` : ''
    }
    fit()
    for (const name of ['resize', 'scroll']) view.addEventListener(name, fit)
    return () => {
      for (const name of ['resize', 'scroll']) view.removeEventListener(name, fit)
    }
  }, [])
  return veil
}
