// Под какую ширину разложена страница. Окно стало другой ширины: раскладываем заново.
// Подписи меряются готовым шрифтом, поэтому сначала немного ждём его.
// Опоздал: перекладываем, но открытую карточку не трогаем.
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { type Frame, frameOf } from './layout/frame.ts'

/** Ждём, пока окно перестанут тянуть. */
const PAUSE = 160
/** Дольше без дороги не держим: на медленной сети сначала покажем её запасным шрифтом. */
const FONT_WAIT = 700
/** Как часто смотрим, закрыли ли карточку. */
const CARD_CHECK = 400

/** Буквы обоих алфавитов: у них разные файлы. */
const LETTERS = 'Тa'
const labelFont = () =>
  `800 14px ${getComputedStyle(document.documentElement).getPropertyValue('--font-text')}`

export interface Build {
  frame: Frame
  /** Растёт с каждой раскладкой. */
  count: number
}
export function useFrame(root: RefObject<HTMLElement | null>): Build | null {
  const [build, setBuild] = useState<Build | null>(null)
  const latest = useRef<Build | null>(null)
  const rebuild = useCallback(() => {
    const page = root.current!.closest('main')!
    latest.current = { frame: frameOf(page.clientWidth), count: (latest.current?.count ?? 0) + 1 }
    setBuild(latest.current)
  }, [root])
  /** Новая раскладка на том же месте страницы. */
  const refit = useCallback(() => {
    const page = root.current!.closest('main')!
    const at = page.scrollTop / page.scrollHeight
    flushSync(rebuild)
    page.scrollTop = at * page.scrollHeight
  }, [root, rebuild])
  useLayoutEffect(() => {
    const font = labelFont()
    if (document.fonts.check(font, LETTERS)) return rebuild()
    const page = root.current!.closest('main')!
    let isGone = false
    let timer = window.setTimeout(rebuild, FONT_WAIT)
    const settle = () => {
      if (isGone) return
      clearTimeout(timer)
      if (!latest.current) rebuild()
      else if (page.querySelector('[role=dialog]')) timer = window.setTimeout(settle, CARD_CHECK)
      else refit()
    }
    document.fonts.load(font, LETTERS).then(settle, () => {})
    return () => {
      isGone = true
      clearTimeout(timer)
    }
  }, [root, rebuild, refit])
  useEffect(() => {
    const page = root.current!.closest('main')!
    let wait = 0
    const onResize = () => {
      if (!latest.current || Math.abs(page.clientWidth - latest.current.frame.page) < 2) return
      clearTimeout(wait)
      wait = window.setTimeout(refit, PAUSE)
    }
    addEventListener('resize', onResize)
    return () => {
      clearTimeout(wait)
      removeEventListener('resize', onResize)
    }
  }, [root, refit])
  return build
}
