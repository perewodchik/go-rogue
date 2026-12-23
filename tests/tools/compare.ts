// Сравнивает две папки снимков: node tests/tools/compare.ts <папка> <папка> [часть имени].
// Для каждого отличия пишет долю точек и кладёт в .work/shots/diff картинку: было, стало, разница.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { openBrowser } from '../support/browser.ts'
import { asSource, difference } from '../support/pictures.ts'

const [first = 'old', second = 'new', filter = ''] = process.argv.slice(2)
const folder = (name: string) => resolve('.work/shots', name)
const OUT = folder('diff')
const list = (name: string) =>
  readdirSync(folder(name)).filter((file) => file.endsWith('.png') && file.includes(filter))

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
      const { share, picture } = await page.evaluate(difference, { pair: files.map(asSource), gapOver: 24 })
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
