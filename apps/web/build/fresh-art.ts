// Имя папки рисунков меняется вместе с рисунками. Иначе приложение, сохранённое для работы без сети,
// показывает новой странице прежний рисунок с тем же именем.
import { createHash } from 'node:crypto'
import { globSync, readFileSync, renameSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'

export function freshArt(): Plugin {
  const art = resolve(import.meta.dirname, '../public/art')
  let folder = ''
  let name = 'art'
  return {
    name: 'tropa-fresh-art',
    config: (_, { command }) => {
      if (command === 'build') {
        const hash = createHash('sha1')
        const files = globSync('**/*.*', { cwd: art }).map((file) => file.split(sep).join('/'))
        for (const file of files.toSorted()) hash.update(file).update(readFileSync(join(art, file)))
        name = `art-${hash.digest('hex').slice(0, 8)}`
      }
      return { define: { __ART__: JSON.stringify(name) } }
    },
    configResolved: ({ root, build }) => {
      folder = resolve(root, build.outDir)
    },
    closeBundle() {
      if (name !== 'art') renameSync(join(folder, 'art'), join(folder, name))
    },
  }
}
