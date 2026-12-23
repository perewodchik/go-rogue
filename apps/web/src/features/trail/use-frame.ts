// Под какую ширину разложена страница. Шрифт загрузился или окно стало другой ширины: раскладываем заново.
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { type Frame, frameOf } from './layout/frame.ts'

/** Ждём, пока окно перестанут тянуть. */
const PAUSE = 160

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
  useLayoutEffect(rebuild, [rebuild])
  // Подписи меряются готовым шрифтом. Браузер просит его только при первом замере,
  // поэтому спрашиваем после раскладки.
  const isBuilt = !!build
  useEffect(() => {
    if (!isBuilt || document.fonts.status === 'loaded') return
    let gone = false
    void document.fonts.ready.then(() => {
      if (!gone) rebuild()
    })
    return () => {
      gone = true
    }
  }, [isBuilt, rebuild])
  useEffect(() => {
    const page = root.current!.closest('main')!
    let wait = 0
    const refit = () => {
      const at = page.scrollTop / page.scrollHeight
      flushSync(rebuild)
      page.scrollTop = at * page.scrollHeight
    }
    const onResize = () => {
      if (Math.abs(page.clientWidth - latest.current!.frame.page) < 2) return
      clearTimeout(wait)
      wait = window.setTimeout(refit, PAUSE)
    }
    addEventListener('resize', onResize)
    return () => {
      clearTimeout(wait)
      removeEventListener('resize', onResize)
    }
  }, [root, rebuild])
  return build
}
