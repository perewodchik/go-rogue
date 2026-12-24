// Номера и имена, которые лежат в прогрессе игроков. Они выдаются один раз и дальше не меняются:
// новую задачу можно вписать в любое место списка, номер она получит следующий свободный.
import { writeFileSync } from 'node:fs'
import { toJson } from './json.ts'
import { readOwn } from './sources.ts'
import type { Report } from './verify.ts'

export interface Numbers {
  /** Страница Sensei's Library → имя записки. */
  notes: Record<string, string>
  /** Задачи каждого урока по порядку номеров. */
  problems: Record<string, string[]>
  /** Названия позиций по порядку номеров. */
  positions: string[]
}
const FILE = new URL('source/numbers.json', import.meta.url)
export const readNumbers = (): Numbers => readOwn('numbers')
export const saveNumbers = (numbers: Numbers): void => writeFileSync(FILE, `${toJson(numbers)}\n`)

/** Расставляет по выданным номерам. known: кто какой номер занял, новые дописываются в конец. */
export function inOrder<T>(
  items: readonly T[],
  known: string[],
  nameOf: (item: T) => string,
  where: string,
  report: Report,
): T[] {
  const byName = new Map(items.map((item) => [nameOf(item), item]))
  for (const name of byName.keys()) if (!known.includes(name)) known.push(name)
  return known.flatMap((name, i) => {
    const item = byName.get(name)
    if (item) return [item]
    report(
      `${where}: номер ${i} занимала «${name}», теперь её нет. Номер лежит в прогрессе игроков. ` +
        'Впишите на это место в build/source/numbers.json имя той, что её заменила',
    )
    return []
  })
}
