// Собирает sw.js: список файлов приложения и правила, по которым они открываются без сети.
import { createHash } from 'node:crypto'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { PAGES } from '@tropa/protocol'
import type { Plugin } from 'vite'

export function offline(): Plugin {
  let folder = ''
  return {
    name: 'tropa-offline',
    apply: 'build',
    configResolved: ({ root, build }) => {
      folder = resolve(root, build.outDir)
    },
    closeBundle() {
      const files = globSync('**/*.*', { cwd: folder })
        .map((file) => file.split(sep).join('/'))
        .filter((file) => file !== 'sw.js')
        .toSorted()
      const rules = readFileSync(join(import.meta.dirname, 'offline.js'), 'utf8')
      const hash = createHash('sha1').update(rules)
      for (const file of files) hash.update(file).update(readFileSync(join(folder, file)))
      const version = hash.digest('hex').slice(0, 12)
      const head = `const VERSION = '${version}'\nconst FILES = ${JSON.stringify(files)}\nconst PAGES = ${JSON.stringify(PAGES)}\n`
      writeFileSync(join(folder, 'sw.js'), head + rules)
    },
  }
}
