// Копия видимой части страницы. Из неё потом получается картинка.
import { ComputedStyles } from './computed.ts'
import { fillField, paintCanvas } from './contents.ts'
import { type Album, dataOf } from './files.ts'
import type { Hide } from './privacy.ts'
import { canLift, hasOverlayBar, px, type Scrolled, scrolledOf, shift } from './scrolling.ts'
import { fixUnits } from './styles.ts'

const SKIP = 'script noscript template link meta title head style iframe object embed'.split(' ')
/** Сколько ещё рисуем за краем окна. */
const MARGIN = 300

export interface Seen {
  element: Element
  box: DOMRect
}
export interface CopyOptions {
  width: number
  height: number
  scale: number
  album: Album
  hide: Hide
  /** Стили берём вычисленные, а не из таблиц. */
  computed: boolean
}

export class PageCopy {
  readonly page = document.implementation.createHTMLDocument('')
  /** Правила для отдельных элементов копии. */
  readonly rules: string[] = []
  /** Всё, что видно в окне, с местом. */
  readonly seen: Seen[] = []
  /** Картинки, которые ещё читаются. */
  readonly loading: Promise<void>[] = []
  readonly root: HTMLElement
  text = ''
  private readonly options: CopyOptions
  private readonly computed: ComputedStyles | null
  private readonly moving = movingNow()
  private marked = 0

  constructor(options: CopyOptions) {
    const { width, height, album, computed } = options
    this.options = options
    this.computed = computed ? new ComputedStyles(album) : null
    const body = this.copy(document.body, false, null)!
    this.computed?.close()
    this.root = this.page.importNode(document.documentElement, false)
    this.root.setAttribute('style', album.collect(this.root.getAttribute('style') ?? '', document.baseURI))
    this.root.style.width = px(width)
    this.root.style.height = px(height)
    if (computed) this.root.removeAttribute('class')
    this.root.append(body)
  }

  /** scrolled: на сколько прокручен родитель, если сдвигать приходится детей. */
  private copy(node: Node, inSvg: boolean, scrolled: Scrolled | null): Node | null {
    if (node instanceof Text) return this.copyText(node)
    if (!(node instanceof Element) || SKIP.includes(node.localName) || node.hasAttribute('data-noshot'))
      return null
    const copy = this.page.importNode(node, false) as HTMLElement
    const own = node.getAttribute('style')
    if (own) copy.setAttribute('style', fixUnits(this.options.album.collect(own, document.baseURI)))
    if (!inSvg) {
      const isEmpty = this.place(node as HTMLElement, copy)
      if (scrolled && copy.style.display !== 'none') shift(node, copy, scrolled)
      if (isEmpty) return copy
      if (node.childElementCount && hasOverlayBar(node as HTMLElement))
        copy.style.cssText += ';scrollbar-width:none;scrollbar-gutter:auto'
    }
    this.dress(node, copy)
    if (!this.copyPicture(node, copy, inSvg)) this.copyContents(node, copy, inSvg)
    return copy
  }
  private copyText({ data }: Text): Text {
    const text = this.options.hide(data)
    this.text += text
    // Знаки, которых не бывает в XML.
    return this.page.createTextNode(text.replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, ''))
  }

  /** Спрятанное и далёкое не копируем, далёкое только занимает место. Отвечает, пуста ли копия. */
  private place(element: HTMLElement, copy: HTMLElement): boolean {
    const { width, height } = this.options
    const { display } = getComputedStyle(element)
    if (!element.getClientRects().length && display !== 'contents') {
      copy.style.display = 'none'
      return true
    }
    const box = element.getBoundingClientRect()
    const isNear = ({ top, right, bottom, left }: DOMRect, margin: number) =>
      bottom > -margin && top < height + margin && right > -margin && left < width + margin
    // Содержимое бывает больше своей обёртки: у пейзажа тропы она высотой ноль, а рисунок в тысячи точек.
    const isFar = () =>
      !isNear(box, MARGIN) &&
      ![...element.querySelectorAll('*')].some((inner) => isNear(inner.getBoundingClientRect(), MARGIN))
    // Строчное (inline-flex) пустым не делаем: без текста внутри строка станет выше, и всё ниже съедет.
    if (!/^(inline|contents)/.test(display) && isFar()) {
      // У повёрнутого рамка больше места, которое он занимает.
      const { offsetWidth = box.width, offsetHeight = box.height } = element
      const isTurned = Math.abs(box.height - offsetHeight) > 1 || Math.abs(box.width - offsetWidth) > 1
      const [w, h] = isTurned ? [offsetWidth, offsetHeight] : [box.width, box.height]
      copy.style.cssText += `;box-sizing:border-box;width:${px(w)};height:${px(h)};min-height:0;visibility:hidden`
      return true
    }
    if (box.width && isNear(box, 0) && !element.closest('[inert]')) this.seen.push({ element, box })
    return false
  }

  /** Стили, которых нет в таблицах: вычисленные и те, что сейчас движутся. */
  private dress(element: Element, copy: HTMLElement): void {
    if (this.computed) {
      copy.setAttribute('style', this.computed.of(element))
      for (const { side, css, content } of this.computed.around(element)) {
        this.rules.push(`${this.mark(copy)}${side}{${css}}`)
        this.text += content
      }
    }
    const moving = this.moving.get(element)
    if (!moving) return
    const now = getComputedStyle(element)
    for (const name of moving) copy.style.setProperty(name, now.getPropertyValue(name))
  }
  /** Имя копии для отдельного правила. */
  private mark(copy: HTMLElement): string {
    copy.dataset['shot'] ??= String(++this.marked)
    return `[data-shot="${copy.dataset['shot']}"]`
  }

  /** Отвечает, картинка ли это: внутрь неё идти незачем. */
  private copyPicture(element: Element, copy: HTMLElement, inSvg: boolean): boolean {
    if (element instanceof HTMLCanvasElement) paintCanvas(element, copy, this.options.scale)
    else if (element instanceof HTMLImageElement) this.copyImage(element, copy)
    else if (inSvg && element instanceof SVGImageElement) {
      const link = element.href.baseVal
      copy.removeAttribute('href')
      if (link) this.load(new URL(link, document.baseURI).href, (data) => copy.setAttribute('href', data))
    } else return element instanceof HTMLVideoElement
    return true
  }
  private copyImage(image: HTMLImageElement, copy: HTMLElement): void {
    for (const name of ['src', 'srcset', 'sizes', 'loading', 'alt']) copy.removeAttribute(name)
    const { offsetWidth, offsetHeight } = image
    const url = image.currentSrc || image.src
    const leaveGap = () => {
      copy.style.cssText += `;width:${px(offsetWidth)};height:${px(offsetHeight)};visibility:hidden`
    }
    if (url) this.load(url, (data) => copy.setAttribute('src', data), leaveGap)
  }
  private load(url: string, done: (data: string) => void, failed = () => {}): void {
    this.loading.push(dataOf(url).then(done, failed))
  }

  private copyContents(element: Element, copy: HTMLElement, inSvg: boolean): void {
    const { hide } = this.options
    if (element instanceof HTMLSelectElement) {
      for (const option of element.childNodes) copy.append(this.page.importNode(option, true))
      this.text += element.textContent
      return fillField(element, copy, hide)
    }
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
      this.text += element.placeholder + element.value
      return fillField(element, copy, hide)
    }
    const isSvg = inSvg ? element.localName !== 'foreignObject' : element.localName === 'svg'
    let scrolled = isSvg ? null : scrolledOf(element)
    if (scrolled && canLift(element, scrolled)) {
      const name = this.mark(copy)
      this.rules.push(
        `${name}{scrollbar-color:transparent transparent!important}${name}::before{content:"";display:flow-root;margin-top:${px(-scrolled.y)}}`,
      )
      scrolled = null
    }
    for (const child of element.childNodes) {
      const copied = this.copy(child, isSvg, child instanceof Element ? scrolled : null)
      if (copied) copy.append(copied)
    }
  }
}

const kebab = (name: string) =>
  name.startsWith('--')
    ? name
    : name
        .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
        .replace(/^(webkit|moz)-/, '-$1-')
        .replace('css-', '')

/** Какие свойства у каких элементов сейчас меняет анимация. */
function movingNow(): Map<Element, Set<string>> {
  const moving = new Map<Element, Set<string>>()
  for (const { effect } of document.getAnimations()) {
    if (!(effect instanceof KeyframeEffect) || !effect.target || effect.pseudoElement) continue
    const names = moving.get(effect.target) ?? new Set()
    for (const frame of effect.getKeyframes())
      for (const name in frame)
        if (!/^(offset|computedOffset|easing|composite)$/.test(name)) names.add(kebab(name))
    moving.set(effect.target, names)
  }
  return moving
}
