// node design/art/build.mjs: рисунки из raw/ в приложение. Работает установленным Chrome через Playwright.
// У портретов убирает ровный фон, места, столы и обложки просто сжимает. Рисунок линиями с тем же именем
// из приложения уходит (он остаётся в истории git), список растра пишется в packages/content.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { chromium } from '@playwright/test'

const here = import.meta.dirname
const art = resolve(here, '../../apps/web/public/art')
const list = resolve(here, '../../packages/content/src/painted.json')

/** Кожа почти того же цвета, что фон: с обычным допуском вместе с фоном уходило бы лицо. */
const CLOSE = { viktor: 22, 'hero-a': 22, 'hero-l': 18, 'hero-p': 18 }
/** Цвет лица совпадает с фоном точь-в-точь: внутрь этого овала (x, y, радиус) вырезание не заходит. */
const FACE = { 'hero-d': [530, 485, 170] }

/** Выполняется в браузере: картинка в webp нужных размеров. */
async function convert({ data, portrait, sizes, near: limit, face }) {
  const image = await createImageBitmap(await (await fetch(data)).blob())
  const { width: w, height: h } = image
  const canvas = new OffscreenCanvas(w, h)
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  pen.drawImage(image, 0, 0)
  if (portrait) {
    const picture = pen.getImageData(0, 0, w, h)
    const p = picture.data
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
    const edge = []
    for (let y = 0; y < 300; y += 3) for (const x of [2, 12, 24, w - 24, w - 12, w - 2]) edge.push((y * w + x) * 4)
    const back = [0, 1, 2].map((c) => middle(edge.map((i) => p[i + c])))
    const far = (i) => Math.hypot(p[i * 4] - back[0], p[i * 4 + 1] - back[1], p[i * 4 + 2] - back[2])
    // Фон только то, что связано с краем: блики похожего цвета остаются на лице.
    const outside = new Uint8Array(w * h)
    const queue = []
    const isFace = (i) => face && Math.hypot((i % w) - face[0], Math.floor(i / w) - face[1]) < face[2]
    const visit = (i) => !outside[i] && !isFace(i) && far(i) < limit && ((outside[i] = 1), queue.push(i))
    for (let x = 0; x < w; x++) visit(x)
    for (let y = 0; y < h; y++) (visit(y * w), visit(y * w + w - 1))
    while (queue.length) {
      const i = queue.pop()
      const x = i % w
      if (x) visit(i - 1)
      if (x < w - 1) visit(i + 1)
      if (i >= w) visit(i - w)
      if (i < w * (h - 1)) visit(i + w)
    }
    const near = (x, y) => {
      for (let b = Math.max(0, y - 3); b <= Math.min(h - 1, y + 3); b++)
        for (let a = Math.max(0, x - 3); a <= Math.min(w - 1, x + 3); a++) if (outside[b * w + a]) return true
      return false
    }
    const alphas = new Float32Array(w * h).fill(1)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (near(x, y)) alphas[y * w + x] = Math.min(1, Math.max(0, (far(y * w + x) - 16) / 34))
    alphas.forEach((alpha, i) => {
      for (let c = 0; c < 3 && alpha < 1; c++)
        if (alpha > 0.02) p[i * 4 + c] = (p[i * 4 + c] - (1 - alpha) * back[c]) / alpha
      p[i * 4 + 3] = alpha * 255
    })
    pen.putImageData(picture, 0, 0)
  }
  const files = []
  for (const size of sizes) {
    const out = new OffscreenCanvas(size, Math.round((size * h) / w))
    const brush = out.getContext('2d')
    brush.imageSmoothingQuality = 'high'
    brush.drawImage(canvas, 0, 0, out.width, out.height)
    const bytes = new Uint8Array(await (await out.convertToBlob({ type: 'image/webp', quality: 0.88 })).arrayBuffer())
    files.push(btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')))
  }
  return files
}

const browser = await chromium.launch({ channel: process.env.CHANNEL ?? 'chrome' })
const page = await browser.newPage()
for (const file of readdirSync(resolve(here, 'raw')).filter((name) => name.endsWith('.png'))) {
  const name = basename(file, '.png')
  const ready = resolve(art, `${name}.webp`)
  // Уже перенесённый рисунок не трогаем: другой браузер сжал бы его иначе, и файл изменился бы зря.
  if (existsSync(ready) && statSync(ready).mtimeMs >= statSync(resolve(here, 'raw', file)).mtimeMs) continue
  const portrait = !/^(place|table|cover)-/.test(name)
  const data = `data:image/png;base64,${readFileSync(resolve(here, 'raw', file), 'base64')}`
  const [big, small] = await page.evaluate(convert, { data, portrait, near: CLOSE[name] ?? 34, face: FACE[name], sizes: portrait ? [768, 208] : [name.startsWith('cover-') ? 768 : name.startsWith('place-') ? 1920 : 1344] })
  writeFileSync(ready, big, 'base64')
  if (small) writeFileSync(resolve(art, 'small', `${name}.webp`), small, 'base64')
  const drawn = resolve(art, `${name}.svg`)
  if (existsSync(drawn)) rmSync(drawn)
}
await browser.close()

const painted = readdirSync(art).filter((name) => name.endsWith('.webp'))
writeFileSync(list, `${JSON.stringify(painted.map((name) => basename(name, '.webp')).sort(), null, 2)}\n`)
execFileSync(process.execPath, [resolve(here, '../../node_modules/prettier/bin/prettier.cjs'), '--write', list])
console.log(`Рисунков из растра: ${painted.length}`)
