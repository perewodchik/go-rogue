// Карта веток под мышью: её тянут за любое место. Колесо и палец прокручивают её сами.
import { type RefObject, useEffect } from 'react'

/** Рука дрогнула: это ещё нажатие на ход, а не протяжка. */
const SLACK = 4

function pan(host: HTMLElement, down: PointerEvent): void {
  if (down.pointerType !== 'mouse' || down.button !== 0) return
  const from = host.scrollTop
  const listening = new AbortController()
  const { signal } = listening
  const stop = () => {
    listening.abort()
    delete host.dataset['pan']
  }
  host.addEventListener(
    'pointermove',
    (event) => {
      if (!event.buttons) return stop()
      const [dx, dy] = [event.clientX - down.clientX, event.clientY - down.clientY]
      if (!host.dataset['pan'] && Math.hypot(dx, dy) <= SLACK) return
      // Захват уводит нажатие с хода на карту: протяжка по карте не прыгает.
      host.setPointerCapture(event.pointerId)
      host.dataset['pan'] = ''
      host.scrollTop = from - dy
    },
    { signal },
  )
  for (const end of ['pointerup', 'pointercancel'] as const) host.addEventListener(end, stop, { signal })
}

export function usePan(place: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const host = place.current!
    const listening = new AbortController()
    const { signal } = listening
    host.addEventListener('pointerdown', (event) => pan(host, event), { signal })
    return () => listening.abort()
  }, [place])
}
