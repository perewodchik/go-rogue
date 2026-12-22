// Берёт диаграммы статей по номеру и проверяет, что их ходы возможны.
import { ascii } from './senseis-lib.mjs'

export function diagrams(sl) {
  const cache = new Map(), used = []
  const diagram = ([page, n, text]) => {
    if (!cache.has(page)) {
      const p = sl.page(page)
      if (!p) throw new Error(`нет статьи ${page}`)
      cache.set(page, p.blocks.filter((b) => b.d))
    }
    const b = cache.get(page)[n]
    if (!b) throw new Error(`нет диаграммы ${page}#${n}`)
    legal(b.d, `${page}#${n}`)
    used.push(b.d)
    const first = b.d.moves[0]?.[0]
    return { text, page, original: b.caption, art: ascii(b.d), first: first === 'B' ? 'Нечётные ходы чёрных.' : first === 'W' ? 'Нечётные ходы белых.' : '', sgf: b.d }
  }
  return { diagram, used }
}
export const show = (d) => `${d.text}.${d.first ? ` ${d.first}` : ''}\n\n\`\`\`text\n${d.art}\n\`\`\`\n`.replace(/([.?!])\./, '$1')

// Ходы диаграммы должны идти в пустые пункты и оставлять камню дыхание.
function legal(d, where) { after(d, where) }
// Позиция после всех ходов диаграммы
export function after(d, where = '') {
  const W = d.size, b = new Map([...d.black.map((p) => [p, 'B']), ...d.white.map((p) => [p, 'W'])])
  const near = (p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [p.charCodeAt(0) - 97 + x, p.charCodeAt(1) - 97 + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < W).map(([x, y]) => String.fromCharCode(97 + x, 97 + y))
  const group = (p) => { const s = new Set([p]); let lib = 0; for (const q of s) for (const r of near(q)) { if (!b.has(r)) lib++; else if (b.get(r) === b.get(p)) s.add(r) } return { s, lib } }
  for (const [c, p] of d.moves) {
    if (b.has(p)) throw new Error(`занятый пункт ${p}: ${where}`)
    b.set(p, c)
    for (const q of near(p)) if (b.has(q) && b.get(q) !== c) { const g = group(q); if (!g.lib) g.s.forEach((x) => b.delete(x)) }
    if (!group(p).lib) throw new Error(`ход без дыханий ${p}: ${where}`)
  }
  return b
}
