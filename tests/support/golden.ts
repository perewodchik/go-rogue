import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const path = (name: string) => resolve(import.meta.dirname, '../golden', `${name}.json`)

export const readGolden = <T>(name: string): T => JSON.parse(readFileSync(path(name), 'utf8')) as T

/** Записывает образец. С ключом --check только сверяет: снятое сейчас должно совпасть с лежащим в git. */
export function saveGolden(name: string, value: unknown): void {
  const lines = Array.isArray(value)
    ? `[\n${value.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`
    : `${JSON.stringify(value, null, 1)}\n`
  if (process.argv.includes('--check')) {
    const same = existsSync(path(name)) && readFileSync(path(name), 'utf8') === lines
    console.log(`${same ? '✓' : '✗'} ${name}`)
    if (!same) process.exitCode = 1
    return
  }
  writeFileSync(path(name), lines)
  console.log(`${name}: ${(lines.length / 1024).toFixed(0)} КБ`)
}
