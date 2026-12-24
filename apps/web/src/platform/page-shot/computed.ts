// Запасной вид стилей: всё вычисленное прямо на элемент.
// Нужен, когда страницу открыли как файл и таблицы стилей прочитать нельзя.
import type { Album } from './files.ts'

const SKIP =
  /^(transition|animation|-webkit-locale|(min-|max-)?(inline|block)-size|(margin|padding|inset|border|scroll|overflow|contain-intrinsic|overscroll).*-(inline|block)|border-(start|end)|inset-(inline|block)|cursor|pointer-events|user-select)/

export class ComputedStyles {
  /** Как элементы выглядят без наших стилей: записываем только отличия. */
  private readonly plain = new Map<string, Record<string, string>>()
  private frame: HTMLIFrameElement | null = null
  private readonly album: Album

  constructor(album: Album) {
    this.album = album
  }
  private plainOf(tag: string): Record<string, string> {
    const known = this.plain.get(tag)
    if (known) return known
    if (!this.frame) {
      this.frame = document.body.appendChild(document.createElement('iframe'))
      this.frame.dataset['noshot'] = ''
      this.frame.style.cssText = 'position:fixed;left:-999px;width:10px;height:10px;border:0'
    }
    const { contentDocument: page, contentWindow: view } = this.frame
    const element = page!.body.appendChild(page!.createElement(tag))
    const computed = view!.getComputedStyle(element)
    const values = Object.fromEntries([...computed].map((name) => [name, computed.getPropertyValue(name)]))
    this.plain.set(tag, values)
    element.remove()
    return values
  }
  private write(computed: CSSStyleDeclaration, tag: string): string {
    const plain = this.plainOf(tag)
    const own = [...computed].flatMap((name) => {
      if (SKIP.test(name)) return []
      const value = computed.getPropertyValue(name)
      const isOwn = value !== plain[name] || name === 'color' || name.startsWith('font')
      return isOwn ? `${name}:${value};` : []
    })
    return this.album.collect(own.join(''), document.baseURI)
  }
  of(element: Element): string {
    return this.write(getComputedStyle(element), element instanceof SVGElement ? 'span' : element.localName)
  }
  /** То, что стили дорисовали до и после. */
  around(element: Element): { side: string; css: string; content: string }[] {
    if (element instanceof SVGElement) return []
    return ['::before', '::after'].flatMap((side) => {
      const computed = getComputedStyle(element, side)
      const { content } = computed
      if (content === 'none' || content === 'normal') return []
      return { side, css: `${this.write(computed, 'span')}content:${content}`, content }
    })
  }
  close(): void {
    this.frame?.remove()
  }
}
