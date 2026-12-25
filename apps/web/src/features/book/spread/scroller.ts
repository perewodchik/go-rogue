/** Что прокручивается вокруг: на развороте сама страница книги, на узком экране весь экран. */
export function scrollerOf(node: HTMLElement): HTMLElement {
  const page = node.closest<HTMLElement>('[data-scroll]')
  return page && getComputedStyle(page).overflowY !== 'visible' ? page : node.closest('main')!
}
