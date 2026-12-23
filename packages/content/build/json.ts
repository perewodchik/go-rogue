import { writeFileSync } from 'node:fs'

const WIDTH = 110

/** JSON, который удобно читать и сравнивать: короткое в одну строку, длинное по строкам. */
export function toJson(value: unknown, indent = ''): string {
  const flat = JSON.stringify(value)
  if (!value || typeof value !== 'object') return flat
  const spaced = flatten(value)
  if (indent.length + spaced.length <= WIDTH) return spaced
  const inner = `${indent}  `
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === 'string' && item.length < 6)) return wrap(value, indent)
    return `[\n${value.map((item) => inner + toJson(item, inner)).join(',\n')}\n${indent}]`
  }
  const fields = Object.entries(value)
    .filter(([, item]) => item !== undefined)
    .map(([key, item]) => `${inner}${JSON.stringify(key)}: ${toJson(item, inner)}`)
  return `{\n${fields.join(',\n')}\n${indent}}`
}

function flatten(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(flatten).join(', ')}]`
  if (!value || typeof value !== 'object') return JSON.stringify(value)
  const fields = Object.entries(value).filter(([, item]) => item !== undefined)
  if (!fields.length) return '{}'
  return `{ ${fields.map(([key, item]) => `${JSON.stringify(key)}: ${flatten(item)}`).join(', ')} }`
}

/** Список пунктов: сколько поместится в строку. */
function wrap(items: string[], indent: string): string {
  const lines = ['']
  for (const [i, item] of items.entries()) {
    const text = JSON.stringify(item) + (i < items.length - 1 ? ',' : '')
    const line = lines.at(-1)!
    if (line && indent.length + 2 + line.length + text.length + 1 > WIDTH) lines.push(text)
    else lines[lines.length - 1] = line ? `${line} ${text}` : text
  }
  return `[\n${lines.map((line) => `${indent}  ${line}`).join('\n')}\n${indent}]`
}

const DATA = new URL('../src/data/built/', import.meta.url)
export function saveData(name: string, value: unknown): void {
  writeFileSync(new URL(`${name}.json`, DATA), `${toJson(value)}\n`)
}
