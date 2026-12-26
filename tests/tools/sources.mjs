// npm run sources: скачивает источники по го из ветки sources в .work/sources.
// В main их нет нарочно: Vercel скачивал бы их при каждой сборке.
// Файлы больше 100 МБ GitHub не берёт, поэтому они лежат кусками.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'

const PLACE = resolve('.work/sources')
const files = JSON.parse(readFileSync(new URL('./sources.json', import.meta.url), 'utf8'))

async function hashOf(path) {
  const hash = createHash('sha256')
  await pipeline(createReadStream(path), hash)
  return hash.digest('hex')
}
const isReady = async ({ name, sha256 }) =>
  existsSync(join(PLACE, name)) && (await hashOf(join(PLACE, name))) === sha256

/** Запускает git. Вывод идёт в stdout, если его передали. */
function git(args, stdout) {
  const child = spawn('git', args, { stdio: ['ignore', stdout ? 'pipe' : 'inherit', 'inherit'] })
  const closed = new Promise((done, fail) => {
    child.on('error', fail)
    child.on('close', (code) => (code ? fail(new Error(`git ${args[0]}: код ${code}`)) : done()))
  })
  return Promise.all([closed, stdout && pipeline(child.stdout, stdout, { end: false })])
}

async function assemble(commit, file) {
  const draft = join(PLACE, `${file.name}.part`)
  const out = createWriteStream(draft)
  for (const part of file.parts) await git(['cat-file', 'blob', `${commit}:${part}`], out)
  await new Promise((done, fail) => out.on('error', fail).end(done))
  if ((await hashOf(draft)) !== file.sha256) throw new Error(`${file.name}: файл скачался с ошибкой`)
  renameSync(draft, join(PLACE, file.name))
}

mkdirSync(PLACE, { recursive: true })
const missing = []
for (const file of files) if (!(await isReady(file))) missing.push(file)
if (missing.length) {
  await git(['fetch', '--depth=1', '--no-tags', 'origin', 'refs/heads/sources'])
  for (const file of missing) await assemble('FETCH_HEAD', file)
}
for (const { name, about } of files) console.log(`.work/sources/${name}: ${about}`)
