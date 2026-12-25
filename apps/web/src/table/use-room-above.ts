import { type RefObject, useLayoutEffect } from 'react'

/**
 * Лист над доской: доска берёт всё место, которое он не занял. key меняется, когда на листе другой разговор.
 * Внутри одного разговора лист только растёт в счёт доски: от каждой реплики она не прыгает.
 */
export function useRoomAbove(sheet: RefObject<HTMLElement | null>, isOn: boolean, key: unknown): void {
  useLayoutEffect(() => {
    if (!isOn) return
    const { style } = sheet.current!.closest<HTMLElement>('[data-stage]')!
    let most = 0
    let width = 0
    const measure = () => {
      const { offsetHeight, offsetWidth } = sheet.current!
      // Пока выбирают «Вид», листа не видно.
      if (!offsetHeight) return
      if (offsetWidth !== width) most = 0
      width = offsetWidth
      most = Math.max(most, offsetHeight)
      style.setProperty('--over', `${most}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(sheet.current!)
    return () => {
      observer.disconnect()
      style.removeProperty('--over')
    }
  }, [sheet, isOn, key])
}
