// Откуда берутся русские строки: данные пакета content и вызовы перевода в коде.
import { existsSync, globSync, readFileSync } from 'node:fs'

const RUSSIAN = /[А-Яа-яЁё]/
const CODE = ['apps/web/src/**/*.{ts,tsx}', 'packages/{ui,board,content}/src/**/*.{ts,tsx}']
/** Инструменты разработчика не переводим: игрок их не видит. */
const SKIP =
  /\.(test|stories)\.tsx?$|features[\\/](debug|dev|design|journey|remarks)[\\/]|features[\\/]match[\\/]draft[\\/]|draft[\\/]\w+Draft\.tsx$|app[\\/]dev-tools\.tsx$|model[\\/]lab\.ts$/

/** Занятия курса целиком состоят из текста: переводим каждую строку в кавычках. */
const LESSONS = 'apps/web/src/features/course/{lessons,corners/lessons,shapes/lessons}/*.ts'

/** t('…'), i18n.now.t('…'), msg('…') и готовые фразы { t: '…' }. */
const CALLS = /(?:\b(?:t|msg)\(\s*|\bt:\s*)(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\$]|\\.)*)`)/g
/** Подписи в списках тем, досок, камней и сцен. */
const FIELDS = /\b(?:name|when|note|about|label|title)\s*[:=]\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g

const unescape = (text: string) =>
  text
    .replace(/\\u([\da-f]{4})/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/\\n/g, '\n')
    .replace(/\\(.)/g, '$1')

export function stringsInCode(source: string): string[] {
  return [...source.matchAll(CALLS), ...source.matchAll(FIELDS)]
    .map((match) => unescape(match[1] ?? match[2] ?? match[3] ?? ''))
    .filter((text) => RUSSIAN.test(text))
}

function stringsInData(value: unknown): string[] {
  if (typeof value === 'string') return RUSSIAN.test(value) ? [value] : []
  return value && typeof value === 'object' ? Object.values(value).flatMap(stringsInData) : []
}

export function collectSources(): Set<string> {
  const code = globSync(CODE)
    .filter((file) => !SKIP.test(file))
    .flatMap((file) => stringsInCode(readFileSync(file, 'utf8')))
  const folder = 'packages/content/src/data'
  const data = existsSync(folder)
    ? globSync(`${folder}/**/*.json`).flatMap((file) => stringsInData(JSON.parse(readFileSync(file, 'utf8'))))
    : []
  const course = globSync(LESSONS).flatMap((file) => quotedIn(readFileSync(file, 'utf8')))
  return new Set([...code, ...data, ...course.filter((text) => RUSSIAN.test(text))])
}

const quotedIn = (source: string) =>
  [...source.matchAll(QUOTED)].map((match) => unescape(match[1] ?? match[2] ?? ''))

/** Все строки кода в кавычках: и те, что выбраны условием или лежат в таблице. */
const QUOTED = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g

export function collectQuoted(): Set<string> {
  const files = globSync([...CODE, 'apps/server/src/**/*.ts']).filter((file) => !SKIP.test(file))
  const texts = files.flatMap((file) => quotedIn(readFileSync(file, 'utf8')))
  return new Set(texts.filter((text) => RUSSIAN.test(text)))
}
