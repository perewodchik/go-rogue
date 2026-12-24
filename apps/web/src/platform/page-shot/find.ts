import type { Seen } from './PageCopy.ts'
import type { Hide } from './privacy.ts'

/** Что под точкой: самый маленький видимый элемент. Разработчику это полезнее, чем кружок на картинке. */
export const finder =
  (seen: readonly Seen[], hide: Hide) =>
  (x: number, y: number): string => {
    let best: Element | null = null
    let area = Infinity
    for (const { element, box } of seen) {
      const own = box.width * box.height
      const isInside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
      if (!isInside || own > area) continue
      best = element
      area = own
    }
    return best ? describe(best, hide) : ''
  }

function describe(element: Element, hide: Hide): string {
  const path: string[] = []
  for (let each: Element | null = element; each && each !== document.body && path.length < 5;) {
    const id = each.id && `#${each.id}`
    const classes = [...each.classList].slice(0, 3).map((name) => `.${name}`)
    path.unshift(each.localName + id + classes.join(''))
    each = each.parentElement
  }
  const said = (element as HTMLElement).innerText || element.getAttribute('aria-label') || ''
  const words = hide(said.trim().replace(/\s+/g, ' ')).slice(0, 80)
  return path.join(' > ') + (words && ` «${words}»`)
}
