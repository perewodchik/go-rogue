// npm run katago: кладёт KataGo в apps/server/katago. Нужен Mac с процессором Apple, интернет и 700 МБ.
// Архивы официальные, из Homebrew, у каждого проверяется контрольная сумма. Систему не меняет.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { chmod, copyFile, mkdir, readdir, rename, rm } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { findKatago, KATAGO_HOME } from './places.ts'

const PACKAGES = {
  xz: '39fe47cad9e769942d14213adb4a58823a6b71670563a2a4b3d1434f315e222f',
  zstd: '78df508100eba34ed911f4e3ced121d5d001f1a340ae800f38f2325df56bfe2a',
  libzip: '904a47abb734c9c388a5e2cc0838b35327bbbe44f65fe0f89f7860b1c915db5e',
  abseil: 'ef98deb27b0ef7862d3e165c4f1af970cf58755894f0fe269cc495390f79d5cf',
  protobuf: 'f14884903d2bc45c9ed4597dd440450ed6a64cf5364d02125bb722522427cbad',
  katago: 'b7b0a72fa515871dbcb871f43cf9f6f9311e63705b97fc3c1bf3dae257503987',
}
const MODEL = /b18c384nbt.*\.bin\.gz$/
const work = resolve(KATAGO_HOME, 'download')

const run = (program: string, ...args: string[]) =>
  execFileSync(program, args, { encoding: 'utf8', stdio: 'pipe' })

async function sumOf(file: string): Promise<string> {
  const hash = createHash('sha256')
  await pipeline(createReadStream(file), hash)
  return hash.digest('hex')
}

/** Скачанное раньше берём, если сумма сходится. */
async function fetchPackage(name: string, sum: string): Promise<void> {
  const file = resolve(work, `${name}.tar.gz`)
  if ((await sumOf(file).catch(() => '')) !== sum) {
    console.log(`Скачиваю ${name}`)
    const response = await fetch(`https://ghcr.io/v2/homebrew/core/${name}/blobs/sha256:${sum}`, {
      headers: { Authorization: 'Bearer QQ==' },
    })
    if (!response.ok || !response.body) throw new Error(`${name}: сервер ответил ${response.status}`)
    await pipeline(response.body, createWriteStream(file))
    if ((await sumOf(file)) !== sum) throw new Error(`${name}: контрольная сумма не сошлась`)
  }
  run('tar', '-xzf', file, '-C', work)
}

async function filesIn(folder: string): Promise<string[]> {
  const all = await readdir(folder, { recursive: true, withFileTypes: true })
  // Вторые имена библиотек это ссылки, программа ищет именно по ним.
  return all
    .filter((one) => one.isFile() || one.isSymbolicLink())
    .map((one) => resolve(one.parentPath, one.name))
}

/** Библиотеки лежат рядом с программой, поэтому пути к ним внутри файлов меняем на соседние. */
async function relink(file: string, prefix: string): Promise<void> {
  await chmod(file, 0o755)
  const used = run('otool', '-L', file)
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(' ')[0]!)
    .filter((path) => /^(@@HOMEBREW|@rpath|\/opt\/homebrew)/.test(path))
  const changes = used.flatMap((path) => ['-change', path, `${prefix}/${basename(path)}`])
  if (changes.length) run('install_name_tool', ...changes, file)
  run('codesign', '--force', '--sign', '-', file)
}

async function install(): Promise<void> {
  await mkdir(work, { recursive: true })
  for (const [name, sum] of Object.entries(PACKAGES)) await fetchPackage(name, sum)
  const files = await filesIn(work)
  const bin = resolve(KATAGO_HOME, 'bin')
  const lib = resolve(KATAGO_HOME, 'lib')
  await mkdir(bin, { recursive: true })
  await mkdir(lib, { recursive: true })
  const libraries = files.filter((file) => file.endsWith('.dylib'))
  for (const file of libraries) {
    const to = resolve(lib, basename(file))
    await copyFile(file, to)
    await relink(to, '@loader_path')
  }
  const program = resolve(bin, 'katago')
  await copyFile(
    files.find((file) => file.endsWith('/bin/katago'))!,
    program,
  )
  await relink(program, '@executable_path/../lib')
  console.log(run(program, 'version').split('\n')[0])
  // Модель последней: без неё установка считается незаконченной.
  await rename(
    files.find((file) => MODEL.test(file))!,
    resolve(KATAGO_HOME, 'model.bin.gz'),
  )
  await rm(work, { recursive: true })
}

if (findKatago()) console.log('KataGo уже установлен')
else if (process.platform === 'darwin' && process.arch === 'arm64') await install()
else {
  console.log('Сама команда умеет ставить KataGo только на Mac с процессором Apple.')
  console.log('Скачайте программу: https://github.com/lightvector/KataGo/releases')
  console.log('и сеть b18c384nbt: https://katagotraining.org/networks/')
  console.log(`Распакуйте архив в ${resolve(KATAGO_HOME, 'bin')}`)
  console.log(`Сеть положите туда же под именем ${resolve(KATAGO_HOME, 'model.bin.gz')}`)
  console.log(
    'Сервер найдёт их сам. Лежат в другом месте: TROPA_KATAGO=путь/к/katago и TROPA_KATAGO_MODEL=путь/к/сети',
  )
}
