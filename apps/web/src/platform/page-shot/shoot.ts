// Страница рисует себя сама: копия видимого → SVG → холст → JPEG. Ничего никуда не уходит.
import { Album, dataOf, linksIn } from './files.ts'
import { finder } from './find.ts'
import { PROBE, readFonts } from './fonts.ts'
import { PageCopy } from './PageCopy.ts'
import type { Hide } from './privacy.ts'
import { quotedIn, readStyles, rewrite } from './styles.ts'

export interface PageShot {
  /** Картинка целиком: data:image/jpeg. */
  url: string
  /** Размер в точках страницы. */
  w: number
  h: number
  /** Сколько снимали. */
  ms: number
  how: 'sheets' | 'computed' | 'screen'
}
export interface FreshShot extends PageShot {
  /** Описывает элемент под точкой. */
  find(x: number, y: number): string
}

const SVG = 'http://www.w3.org/2000/svg'
const QUALITY = 0.86
/** Длинная сторона картинки. */
export const LONGEST = 1920
const scaleFor = (longest: number) =>
  Math.min(Math.max(1, Math.min(2, devicePixelRatio || 1)), Math.max(LONGEST / longest, 0.5))

async function shoot(hide: Hide, computed: boolean): Promise<FreshShot> {
  const started = performance.now()
  const { clientWidth: width } = document.documentElement
  const height = innerHeight
  const scale = scaleFor(Math.max(width, height))
  const album = new Album()
  const copy = new PageCopy({ width, height, scale, album, hide, computed })
  const styles = await readStyles({ lenient: computed })
  const own = computed ? '' : rewrite(styles, album)
  const [fonts, pictures] = await Promise.all([
    readFonts(styles, copy.text + quotedIn(own)),
    album.rule(),
    ...copy.loading,
  ])
  const style = copy.page.createElement('style')
  const unit = { vw: width, vh: height, vmin: Math.min(width, height), vmax: Math.max(width, height) }
  const units = Object.entries(unit).map(([name, side]) => `--shot-${name}:${side / 100}px`)
  style.textContent = [
    `${fonts.css}:where(a[href]){text-decoration:underline}`,
    own,
    pictures,
    `html{${units.join(';')}}`,
    ...copy.rules,
    '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}',
  ].join('\n')
  copy.root.prepend(style)
  const picture = await toImage(copy.root, width, height, fonts.probes)
  await untilPainted(picture, height, fonts.probes.length)
  const url = toJpeg(picture, { width, height, scale })
  const ms = Math.round(performance.now() - started)
  return {
    url,
    w: width,
    h: height,
    ms,
    how: computed ? 'computed' : 'sheets',
    find: finder(copy.seen, hide),
  }
}

async function toImage(
  root: Element,
  width: number,
  height: number,
  probes: string[],
): Promise<HTMLImageElement> {
  const page = new XMLSerializer().serializeToString(root)
  const whole = height + PROBE
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="${SVG}" width="${width}" height="${whole}" viewBox="0 0 ${width} ${whole}">` +
      `<foreignObject x="0" y="0" width="${width}" height="${height}">${page}</foreignObject>` +
      `<foreignObject x="0" y="${height}" width="${width}" height="${PROBE}">` +
      `<div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;height:${PROBE}px;background:#fff">` +
      `${probes.join('')}</div></foreignObject></svg>`,
  )}`
  await image.decode()
  return image
}

/**
 * Картинка готова раньше, чем шрифты внутри неё, и текст пропадает.
 * Под снимком стоит полоска с буквой каждого шрифта: ждём, пока видны все.
 */
async function untilPainted(image: HTMLImageElement, top: number, count: number): Promise<void> {
  if (!count) return
  const width = count * PROBE
  const canvas = Object.assign(document.createElement('canvas'), { width, height: PROBE })
  const paper = canvas.getContext('2d', { willReadFrequently: true })!
  const isDark = (value: number, i: number) => i % 4 === 0 && value < 140
  const isSeen = (_: unknown, i: number) => paper.getImageData(i * PROBE, 0, PROBE, PROBE).data.some(isDark)
  for (let tries = 0; tries < 60; tries++) {
    paper.fillStyle = 'white'
    paper.fillRect(0, 0, width, PROBE)
    paper.drawImage(image, 0, top, width, PROBE, 0, 0, width, PROBE)
    if (Array.from({ length: count }).every(isSeen)) return
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

function toJpeg(image: HTMLImageElement, size: { width: number; height: number; scale: number }): string {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(size.width * size.scale)
  canvas.height = Math.round(size.height * size.scale)
  const paper = canvas.getContext('2d')!
  paper.fillStyle = getComputedStyle(document.body).backgroundColor
  paper.fillRect(0, 0, canvas.width, canvas.height)
  paper.drawImage(image, 0, 0, size.width, size.height, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', QUALITY)
}

/** Не вышло по таблицам стилей: пробуем по вычисленным стилям. */
export const shootPage = (hide: Hide): Promise<FreshShot> => shoot(hide, false).catch(() => shoot(hide, true))

/** Заранее читает стили, шрифты и картинки, чтобы сам снимок был быстрым. */
export async function warmUp(): Promise<void> {
  const styles = await readStyles().catch(() => null)
  if (!styles) return
  await readFonts(styles, `${document.body.innerText}0123456789№•`)
  const pictures = [...document.querySelectorAll('[style*="url("]')].flatMap((element) => {
    const { top, bottom } = element.getBoundingClientRect()
    if (bottom < -300 || top > innerHeight + 300) return []
    return linksIn(element.getAttribute('style')!).filter((link) => link && !link.startsWith('data:'))
  })
  await Promise.allSettled([...new Set(pictures)].map((link) => dataOf(new URL(link, document.baseURI).href)))
}
