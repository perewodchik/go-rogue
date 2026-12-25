// Коды ошибок прототипа и нового договора совпадают: старый браузер работает с новым сервером.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { ERROR_CODES } from '../../packages/protocol/src/index.ts'

const folder = join(import.meta.dirname, '../../design/concepts/tropa/server')
const source = ['server.mjs', ...readdirSync(join(folder, 'lib')).map((file) => `lib/${file}`)]
  .map((file) => readFileSync(join(folder, file), 'utf8'))
  .join('\n')

test('каждая ошибка сервера прототипа есть в договоре, и лишних нет', () => {
  const thrown = [
    ...source.matchAll(/new Fault\(\s*'([a-z_]+)'/g),
    ...source.matchAll(/need\([^;]*?,\s*'([a-z_]+)'/g),
  ]
  const texts = /TEXT\s*=\s*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? ''
  const named = [...texts.matchAll(/([a-z_]+):\s*'/g)].map((match) => match[1])
  expect(thrown.length).toBeGreaterThan(20)
  for (const [, code] of thrown) expect(ERROR_CODES).toContain(code)
  // Fox, входа в OGS паролем и хозяина сайта в прототипе не было.
  const known = ERROR_CODES.filter((code) => !/^(fox|ogs)_/.test(code) && code !== 'admin_key')
  expect(known.sort()).toEqual(named.sort())
})
