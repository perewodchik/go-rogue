// Сравнивает две папки снимков: node tests/tools/compare.ts <папка> <папка> [часть имени].
// Для каждого отличия пишет долю точек и кладёт в .work/shots/diff картинку: было, стало, разница.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { openBrowser } from '../support/browser.ts'

const [first = 'old', second = 'new', filter = ''] = process.argv.slice(2)
const folder = (name: string) => resolve('.work/shots', name)
const OUT = folder('diff')
const list = (name: string) =>
  readdirSync(folder(name)).filter((file) => file.endsWith('.png') && file.includes(filter))

/** Считает точки, у которых цвет ушёл заметно: сглаживание букв не в счёт. */
async function difference([a, b]: string[]) {
  const load = async (source: string) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return image
  }
  const images = [await load(a!), await load(b!)]
  const width = Math.max(...images.map((image) => image.width))
  const height = Math.max(...images.map((image) => image.height))
  const canvas = document.createElement('canvas')
  canvas.width = width * 3
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  images.forEach((image, i) => pen.drawImage(image, i * width, 0))
  const [one, two] = [0, 1].map((i) => pen.getImageData(i * width, 0, width, height).data)
  const marks = pen.createImageData(width, height)
  let changed = 0
  for (let i = 0; i < one!.length; i += 4) {
    const gap = Math.max(...[0, 1, 2].map((c) => Math.abs(one![i + c]! - two![i + c]!)))
    if (gap > 24) changed++
    marks.data.set([255, 255 - Math.min(255, gap * 3), 255 - Math.min(255, gap * 3), 255], i)
  }
  pen.putImageData(marks, width * 2, 0)
  return { share: changed / (width * height), picture: changed ? canvas.toDataURL('image/png') : '' }
}

const names = list(first)
const there = new Set(list(second))
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const browser = await openBrowser()
const rows: { name: string; share: number }[] = []
const queue = names.filter((name) => there.has(name))
await Promise.all(
  Array.from({ length: 5 }, async () => {
    const page = await browser.newPage()
    for (let name = queue.shift(); name; name = queue.shift()) {
      const files = [first, second].map((side) => readFileSync(`${folder(side)}/${name}`))
      if (files[0]!.equals(files[1]!)) {
        rows.push({ name, share: 0 })
        continue
      }
      const sources = files.map((file) => `data:image/png;base64,${file.toString('base64')}`)
      const { share, picture } = await page.evaluate(difference, sources)
      rows.push({ name, share })
      if (picture) writeFileSync(`${OUT}/${name}`, Buffer.from(picture.split(',')[1]!, 'base64'))
    }
  }),
)
await browser.close()
rows.sort((a, b) => b.share - a.share)
for (const { name, share } of rows.filter((row) => row.share > 0).slice(0, 40))
  console.log(`${(share * 100).toFixed(2).padStart(6)} %  ${name}`)
const missing = names.filter((name) => !there.has(name))
if (missing.length) console.log(`нет во второй папке: ${missing.length}, например ${missing[0]}`)
console.log(`сравнено ${rows.length}, совпало точка в точку ${rows.filter((row) => !row.share).length}`)
