// Прокрутка: у копии её нет, поэтому сдвигаем содержимое.
export interface Scrolled {
  x: number
  y: number
  top: number
  pad: number
}
export const px = (value: number): string => `${Math.round(value * 100) / 100}px`

/** На сколько прокручен элемент. null: не прокручен. */
export function scrolledOf(element: Element): Scrolled | null {
  const { scrollLeft: x, scrollTop: y } = element
  if (!x && !y) return null
  const { overflowX, overflowY, paddingTop } = getComputedStyle(element)
  if (/visible/.test(overflowY + overflowX)) return null
  return {
    x,
    y,
    top: element.getBoundingClientRect().top + element.clientTop,
    pad: parseFloat(paddingTop) || 0,
  }
}
/**
 * Обычному блоку хватает пустой строки сверху с отрицательным отступом.
 * Она flow-root: иначе её отступ слился бы с отрицательным отступом самой страницы.
 */
export const canLift = (element: Element, { x }: Scrolled): boolean =>
  !x &&
  /^(block|flow-root|list-item)$/.test(getComputedStyle(element).display) &&
  getComputedStyle(element, '::before').content === 'none'

/** Сдвигает копию ребёнка прокрученного элемента. Прилипшее остаётся там, где прилипло. */
export function shift(element: Element, copy: HTMLElement, { x, y, top, pad }: Scrolled): void {
  const { position, marginTop } = getComputedStyle(element)
  let move = -y
  if (position === 'sticky') {
    const here = element.getBoundingClientRect().top - top
    const above = element.previousElementSibling
    const own = above ? above.getBoundingClientRect().bottom - top + y : pad + (parseFloat(marginTop) || 0)
    if (here > own - y + 1) move = here - own
  }
  copy.style.translate = `${px(-x)} ${px(move)}`
}
/** На телефоне полоса прокрутки места не занимает. */
export function hasOverlayBar(element: HTMLElement): boolean {
  const { overflowX, overflowY, borderLeftWidth, borderRightWidth } = getComputedStyle(element)
  const bar =
    element.offsetWidth - element.clientWidth - parseFloat(borderLeftWidth) - parseFloat(borderRightWidth)
  return /auto|scroll/.test(overflowY + overflowX) && bar < 1
}
