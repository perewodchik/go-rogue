// Карта веток под мышью: колесо и протяжка. Палец прокручивает её сам.
import { type RefObject, useEffect } from 'react'

/** Рука дрогнула: это ещё нажатие на ход, а не протяжка. */
const SLACK = 4
const ROW = 26

/** Вниз, пока есть куда, а дальше вбок: партия длинная, а строк в ней мало. */
function roll(host: HTMLElement, event: WheelEvent): void {
  if (event.deltaX || event.ctrlKey || event.shiftKey) return
  const { scrollTop, scrollHeight, clientHeight } = host
  const rest = event.deltaY > 0 ? scrollHeight - clientHeight - scrollTop : scrollTop
  // Полстроки за краем не повод застрять: сдвигаем и её, и карту.
  if (rest > clientHeight / 2) return
  event.preventDefault()
  // Firefox считает колесо строками, а не пикселями.
  const by = event.deltaMode ? event.deltaY * ROW : event.deltaY
  host.scrollTop += by
  host.scrollLeft += by
}

function pan(host: HTMLElement, down: PointerEvent): void {
  if (down.pointerType !== 'mouse' || down.button !== 0) return
  const from = { left: host.scrollLeft, top: host.scrollTop }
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
      host.scrollTo(from.left - dx, from.top - dy)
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
    host.addEventListener('wheel', (event) => roll(host, event), { signal, passive: false })
    host.addEventListener('pointerdown', (event) => pan(host, event), { signal })
    return () => listening.abort()
  }, [place])
}
