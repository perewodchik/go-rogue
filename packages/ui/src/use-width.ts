import { type RefObject, useLayoutEffect, useState } from 'react'

/** Ширина элемента сейчас. До первого замера ноль, но на экран он с нулём не попадает. */
export function useWidth(place: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const measure = () => setWidth(place.current!.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(place.current!)
    return () => observer.disconnect()
  }, [place])
  return width
}
