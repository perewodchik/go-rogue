// Отформатированная копия прототипа для чтения: node tests/tools/readable.mjs
import { cpSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const from = 'design/concepts/tropa'
const to = '.work/tropa'
rmSync(to, { recursive: true, force: true })
for (const part of ['css', 'js', 'scenes', 'themes', 'server', 'tools', 'index.html']) {
  cpSync(`${from}/${part}`, `${to}/${part}`, {
    recursive: true,
    filter: (path) => !path.replaceAll('\\', '/').includes('server/data'),
  })
}
const code = `${to}/{css,js/core,js/ui,scenes,themes,server,tools}/**/*.{js,mjs,css}`
const data = `${to}/js/data/{world,scenery,topics,art}.js`
const style = ['--print-width', '110', '--no-semi', '--single-quote', '--log-level', 'warn']
execFileSync('npx', ['prettier', '--write', '--ignore-path', '.work/none', ...style, code, data], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
console.log(`Готово: ${to}`)
