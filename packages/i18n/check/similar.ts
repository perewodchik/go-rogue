/** Насколько фразы должны быть похожи, чтобы считать одну правкой другой. */
const ENOUGH = 0.7

/** Доля одинакового: 1 значит, что фразы совпали. */
export function likeness(one: string, two: string): number {
  let row = Array.from({ length: two.length + 1 }, (_, i) => i)
  for (let i = 1; i <= one.length; i++) {
    const next = [i]
    for (let j = 1; j <= two.length; j++)
      next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (one[i - 1] === two[j - 1] ? 0 : 1))
    row = next
  }
  return 1 - row.at(-1)! / Math.max(one.length, two.length, 1)
}

/** Пары «старая фраза → новая», самые похожие первыми. Каждая фраза участвует один раз. */
export function matchMoved(lost: readonly string[], missing: readonly string[]): Map<string, string> {
  const pairs = lost
    .flatMap((from) => missing.map((to) => ({ from, to, like: likeness(from, to) })))
    .filter(({ like }) => like >= ENOUGH)
    .toSorted((a, b) => b.like - a.like)
  const moved = new Map<string, string>()
  const taken = new Set<string>()
  for (const { from, to } of pairs) {
    if (moved.has(from) || taken.has(to)) continue
    moved.set(from, to)
    taken.add(to)
  }
  return moved
}
