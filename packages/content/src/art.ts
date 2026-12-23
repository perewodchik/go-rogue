/** Рисунки из растра. Остальные нарисованы линиями. */
const PAINTED = new Set(['goro', 'mika', 'nao', 'place-tea', 'toma'])

/** Где лежит рисунок. small уменьшенный, для круга рядом с именем: он есть только у растра. */
export function artFile(name: string, size?: 'small'): string {
  if (!PAINTED.has(name)) return `art/${name}.svg`
  return `art/${size && name !== 'place-tea' ? 'small/' : ''}${name}.webp`
}
