// Из чего рисуют каталог дизайн-системы. Величины и пояснения к ним читаются прямо из файлов стилей:
// добавили строку в scale.css, и она появилась в каталоге. Приложению для игрока это не нужно.
import colorsFile from '../tokens/colors.css?raw'
import exceptionsFile from '../tokens/exceptions.css?raw'
import scaleFile from '../tokens/scale.css?raw'

export { iconGroups } from '../icons/shapes.tsx'
export { contrast, READABLE, TEXT_PAIRS } from '../themes/contrast.ts'

export interface Token {
  /** Целиком, вместе с двумя чертами. */
  name: string
  value: string
  /** Для чего она: пояснение из файла стилей. */
  note: string
}
/** t текст, s отступы, r скругления, lift толщина, ring обводка, time движение, z слои. */
export type TokenGroup = 't' | 's' | 'r' | 'lift' | 'ring' | 'time' | 'z'

const read = (text: string, group: TokenGroup): Token[] =>
  [...text.matchAll(new RegExp(`(--${group}-[\\w-]+): ([^;]+);(?: /\\* (.*?) \\*/)?`, 'g'))].map(
    ([, name, value, note = '']) => ({ name: name!, value: value!, note }),
  )
export const tokens = (group: TokenGroup): Token[] => read(scaleFile, group)
export const exceptions = (group: TokenGroup): Token[] => read(exceptionsFile, group)

/** Цвета, которые не зависят от района: дерево, фонари, камни. Группу называет строка над ней. */
export function fixedColors(): { about: string; colors: Token[] }[] {
  const root = colorsFile.match(/:root \{([\s\S]*?)\n\s*transition:/)?.[1] ?? ''
  const groups: { about: string; colors: Token[] }[] = []
  for (const line of root.split('\n')) {
    const about = line.match(/^\s*\/\* (.*?) \*\/\s*$/)?.[1]
    const color = line.match(/(--[\w-]+): (.+);/)
    if (about) groups.push({ about, colors: [] })
    if (color) groups.at(-1)?.colors.push({ name: color[1]!, value: color[2]!, note: '' })
  }
  return groups
}
