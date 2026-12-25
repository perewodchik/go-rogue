// Сохранённые примеры: партии, подсчёт, слияния. Если ответ изменился нечаянно, это ошибка.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const readGolden = <T>(name: string): T =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, '../golden', `${name}.json`), 'utf8')) as T
