import painted from './painted.json' with { type: 'json' }

/** Рисунки из растра, список пишет design/art/build.mjs. Остальные нарисованы линиями. */
const PAINTED = new Set<string>(painted)
/** Места, столы и обложки книг: уменьшенных у них нет. */
const WIDE = /^(place|table|cover)-/

/** Где лежит рисунок. small уменьшенный, для круга рядом с именем: он есть только у растра. */
export function artFile(name: string, size?: 'small'): string {
  if (!PAINTED.has(name)) return `art/${name}.svg`
  return `art/${size && !WIDE.test(name) ? 'small/' : ''}${name}.webp`
}
