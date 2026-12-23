// Образцы тропы: координаты дороги, шагов, вывесок и сценок, замеры подписей и отпечаток рисунка пейзажа.
// Полная разметка пейзажей большая, поэтому в git лежит отпечаток, а сама она в .work/landscapes.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { keepFonts, NOW, openBrowser, prepare, servePrototype } from '../support/browser.ts'
import { saveGolden } from '../support/golden.ts'
import { STATES } from '../support/states.ts'

/* eslint-disable @typescript-eslint/no-explicit-any -- внутренности прототипа без типов */
declare const window: any

const WIDTHS = [390, 700, 820, 1071, 1366, 1600, 1920]
const LANGS = ['ru', 'en', 'zh']
const FULL = '.work/landscapes'

/** Запоминает каждый замер текста: раскладку потом можно посчитать без браузера. */
function listen() {
  const texts: Record<string, number> = {}
  const boxes: Record<string, number[]> = {}
  const measure = CanvasRenderingContext2D.prototype.measureText
  CanvasRenderingContext2D.prototype.measureText = function (text) {
    const result = measure.call(this, text)
    const [weight, size] = this.font.split(' ')
    texts[`${weight}|${size}|${text}`] = result.width
    return result
  }
  const box = SVGGraphicsElement.prototype.getBBox
  SVGGraphicsElement.prototype.getBBox = function () {
    const result = box.call(this)
    boxes[this.innerHTML] = [result.x, result.y, result.width, result.height]
    return result
  }
  Object.assign(window, { heard: { texts, boxes } })
}

/** Открывает район и возвращает то, что получила и отдала раскладка. */
function layout(id: string) {
  const T = window.Tropa
  let seen: any = null
  const draw = (T.drawLandscape ??= T.landscape)
  T.landscape = (d: any, q: any, f: any, H: number) => {
    const art = draw(d, q, f, H)
    seen = { q, f, H, art }
    return art
  }
  T.go(`trail/${id}`)
  const { q, f, H, art } = seen
  const plain = (value: unknown) =>
    JSON.parse(
      JSON.stringify(value, (key, item) => (typeof item === 'function' || key === 'from' ? undefined : item)),
    )
  const { road, soft, hard, ...rest } = q
  const nodes = rest.nodes.map((n: any) => {
    const { id, i, l, x, y, tx, ty, r, tag } = n
    return { id, i, l, x, y, tx, ty, r, tag }
  })
  const seat = T.seat(T.district(id), f)
  const page = document.querySelector('#page') as HTMLElement
  const gate = page.querySelector('.gate')?.getBoundingClientRect()
  return {
    art: art as string,
    layout: {
      frame: f,
      seat,
      height: H,
      ...plain({ ...rest, nodes }),
      road: { count: road.length, points: road.filter((_: any, i: number) => i % 12 === 0) },
      obstacles: { soft: soft.length, hard: hard.map(({ x, y, w, h, line }: any) => ({ x, y, w, h, line })) },
      gateBox: gate && [gate.width, gate.height],
      pageHeight: page.scrollHeight,
    },
  }
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 20)
const [browser, site] = await Promise.all([openBrowser(), servePrototype()])
mkdirSync(FULL, { recursive: true })

async function capture(lang: string) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } })
  await keepFonts(context)
  const page = await context.newPage()
  await page.clock.setFixedTime(NOW)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(listen)
  await prepare(page, { state: STATES[5]!.state, lang })
  await page.goto(site.url)
  await page.waitForFunction(() => window.Tropa?.tab)
  await page.evaluate(() => document.fonts.ready)
  const districts: string[] = await page.evaluate(() => window.Tropa.districts.map((d: any) => d.id))
  // Первый проход только подгружает части шрифта: китайский приходит кусками по мере появления знаков.
  for (const id of districts) {
    await page.evaluate(layout, id)
    await page.evaluate(() => document.fonts.ready)
  }
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => Object.keys(window.heard.texts).forEach((key) => delete window.heard.texts[key]))
  const rows: object[] = []
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 })
    for (const id of districts) {
      const { art, layout: found } = await page.evaluate(layout, id)
      const clean = stripCounter(art)
      writeFileSync(`${FULL}/${lang}-${width}-${id}.svg`, clean)
      rows.push({ width, id, ...found, art: { length: clean.length, hash: hash(clean) } })
    }
  }
  const heard = await page.evaluate(() => window.heard)
  await context.close()
  saveGolden(`trail-${lang}`, rows)
  return heard as { texts: Record<string, number>; boxes: Record<string, number[]> }
}

/** Номер пейзажа в именах заливок растёт с каждым показом, поэтому заменяем его одной буквой. */
function stripCounter(art: string): string {
  const number = /id="[^"]*?(-\d+)"/.exec(art)?.[1]
  return number ? art.replaceAll(new RegExp(`${number}(?=["')])`, 'g'), '-N') : art
}

const heard = await Promise.all(LANGS.map(capture))
const texts = Object.fromEntries(
  Object.entries(Object.assign({}, ...heard.map((h) => h.texts)) as Record<string, number>).sort(
    ([a], [b]) => (a < b ? -1 : 1),
  ),
)
saveGolden('text-widths', texts)
saveGolden('scene-boxes', heard[0]!.boxes)
await browser.close()
site.close()
