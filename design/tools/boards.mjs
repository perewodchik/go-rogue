// Рисует точные доски из SGF, чтобы прикладывать их к промптам как референс.
// Запуск: npm i --no-save @resvg/resvg-js && node design/tools/boards.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const root = new URL('../boards/', import.meta.url)
const require = createRequire(process.env.RESVG_FROM ?? import.meta.url)
const { Resvg } = require('@resvg/resvg-js')

// A — ход партии (127-й, «покрасневшие уши»), остальные пункты для сравнения.
const SHUSAKU = [[9, 8, 'A'], [10, 12, 'B'], [6, 3, 'C'], [2, 9, 'D']]

const jobs = [
  { out: 'board-9x9-match', sgf: 'go-seigen-9x9-1968.sgf', moves: 24 },
  { out: 'board-9x9-final', sgf: 'go-ai-9x9-final.sgf', moves: Infinity, territory: true },
  { out: 'board-19x19-match', sgf: 'shusaku-gennan-1846.sgf', moves: 127 },
  // Угол доски: x и y от 10 до 18, правый и нижний края настоящие.
  { out: 'board-puzzle-corner', sgf: 'ggg-easy-01.sgf', moves: 0, from: 10 },
  { out: 'board-lesson-liberties', sgf: 'lesson-liberties.sgf', moves: 0 },
  { out: 'board-joseki-33', sgf: 'joseki-33.sgf', moves: 3, from: 10 },
  { out: 'board-19x19-choice', sgf: 'shusaku-gennan-1846.sgf', moves: 126, labels: SHUSAKU },
]

const xy = (s) => [s.charCodeAt(0) - 97, s.charCodeAt(1) - 97]

function parse(text) {
  const size = Number(/SZ\[(\d+)\]/.exec(text)?.[1] ?? 19)
  const setup = { B: [], W: [] }
  for (const m of text.matchAll(/A([BW])((?:\s*\[[a-s]{2}\])+)/g))
    for (const p of m[2].matchAll(/\[([a-s]{2})\]/g)) setup[m[1]].push(xy(p[1]))
  const moves = [...text.matchAll(/;\s*([BW])\[([a-s]{0,2})\]/g)].map((m) => [m[1], m[2] ? xy(m[2]) : null])
  const marks = [...(/CR((?:\[[a-s]{2}\])+)/.exec(text)?.[1] ?? '').matchAll(/\[([a-s]{2})\]/g)].map((m) => xy(m[1]))
  const labels = [...(/LB((?:\[[a-s]{2}:\w\])+)/.exec(text)?.[1] ?? '').matchAll(/\[([a-s]{2}):(\w)\]/g)].map((m) => [...xy(m[1]), m[2]])
  return { size, setup, moves, marks, labels }
}

function play({ size, setup, moves }, count) {
  const g = Array.from({ length: size }, () => Array(size).fill(null))
  for (const c of 'BW') for (const [x, y] of setup[c]) g[y][x] = c
  const near = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < size && b < size)
  const group = (x, y) => {
    const seen = new Set([`${x},${y}`]), stack = [[x, y]], stones = []
    let free = 0
    while (stack.length) {
      const [a, b] = stack.pop()
      stones.push([a, b])
      for (const [p, q] of near(a, b)) {
        if (!g[q][p]) free++
        else if (g[q][p] === g[y][x] && !seen.has(`${p},${q}`)) { seen.add(`${p},${q}`); stack.push([p, q]) }
      }
    }
    return { stones, free }
  }
  let last = null
  moves.slice(0, count).forEach(([c, p], i) => {
    if (!p) return
    const [x, y] = p
    if (g[y][x]) throw new Error(`ход ${i + 1}: пункт занят`)
    g[y][x] = c
    for (const [a, b] of near(x, y)) if (g[b][a] && g[b][a] !== c) {
      const e = group(a, b)
      if (!e.free) for (const [s, t] of e.stones) g[t][s] = null
    }
    if (!group(x, y).free) throw new Error(`ход ${i + 1}: самоубийство`)
    last = p
  })
  return { g, last }
}

// Пустые области, которые граничат только с одним цветом. Мёртвые камни не ищем: в выбранной партии их нет.
function territory(g) {
  const size = g.length, seen = new Set(), owned = []
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (g[y][x] || seen.has(`${x},${y}`)) continue
    const area = [], edge = new Set(), stack = [[x, y]]
    seen.add(`${x},${y}`)
    while (stack.length) {
      const [a, b] = stack.pop()
      area.push([a, b])
      for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
        if (p < 0 || q < 0 || p >= size || q >= size) continue
        if (g[q][p]) edge.add(g[q][p])
        else if (!seen.has(`${p},${q}`)) { seen.add(`${p},${q}`); stack.push([p, q]) }
      }
    }
    if (edge.size === 1) for (const p of area) owned.push([...p, [...edge][0]])
  }
  return owned
}

function svg({ size, marks, labels }, g, last, from = 0, owned = []) {
  const n = size - from, W = 1200, cell = W / (n + 0.5), at = (i) => (i - from + 0.75) * cell
  const start = from ? 0 : at(0), end = at(size - 1)
  const lines = [], stones = []
  for (let i = from; i < size; i++)
    lines.push(`<path d="M${at(i)} ${start}V${end}M${start} ${at(i)}H${end}"/>`)
  const stars = { 9: [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]], 19: [3, 9, 15].flatMap((x) => [3, 9, 15].map((y) => [x, y])) }[size] ?? []
  const dots = stars.filter(([x, y]) => x >= from && y >= from).map(([x, y]) => `<circle cx="${at(x)}" cy="${at(y)}" r="${cell * 0.08}"/>`)
  for (let y = from; y < size; y++) for (let x = from; x < size; x++) if (g[y][x])
    stones.push(`<circle cx="${at(x)}" cy="${at(y)}" r="${cell * 0.47}" fill="${g[y][x] === 'B' ? '#1b1b1d' : '#f7f6f2'}" stroke="#1b1b1d" stroke-width="2"/>`)
  const mark = last ? `<circle cx="${at(last[0])}" cy="${at(last[1])}" r="${cell * 0.2}" fill="none" stroke="${g[last[1]][last[0]] === 'B' ? '#f7f6f2' : '#1b1b1d'}" stroke-width="5"/>` : ''
  const rings = marks.map(([x, y]) => `<circle cx="${at(x)}" cy="${at(y)}" r="${cell * 0.18}" fill="#d9ae6c" stroke="#a8321f" stroke-width="8"/>`).join('')
  const letters = labels.map(([x, y, t]) => {
    if (g[y][x]) throw new Error(`буква ${t} на камне`)
    return `<circle cx="${at(x)}" cy="${at(y)}" r="${cell * 0.4}" fill="#d9ae6c"/><text x="${at(x)}" y="${at(y) + cell * 0.24}" font-family="Arial" font-weight="bold" font-size="${cell * 0.68}" text-anchor="middle" fill="#1b1b1d">${t}</text>`
  }).join('')
  const squares = owned.map(([x, y, c]) => `<rect x="${at(x) - cell * 0.13}" y="${at(y) - cell * 0.13}" width="${cell * 0.26}" height="${cell * 0.26}" fill="${c === 'B' ? '#1b1b1d' : '#f7f6f2'}" stroke="#1b1b1d" stroke-width="2"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect width="100%" height="100%" fill="#d9ae6c"/><g stroke="#3a2a17" stroke-width="2.5" stroke-linecap="square">${lines.join('')}</g><g fill="#3a2a17">${dots.join('')}</g>${stones.join('')}${mark}${rings}${squares}${letters}</svg>`
}

for (const { out, sgf, moves, from, labels, territory: showTerritory } of jobs) {
  const game = parse(readFileSync(new URL(`sgf/${sgf}`, root), 'utf8'))
  if (labels) game.labels = labels
  const { g, last } = play(game, moves)
  const owned = showTerritory ? territory(g) : []
  writeFileSync(new URL(`${out}.png`, root), new Resvg(svg(game, g, showTerritory ? null : last, from, owned)).render().asPng())
  const count = (c) => g.flat().filter((s) => s === c).length
  console.log(out, `${game.size}x${game.size}`, `ходов ${Math.min(moves, game.moves.length)}`, `чёрных ${count('B')}, белых ${count('W')}`, showTerritory ? `площадь ${['B', 'W'].map((c) => count(c) + owned.filter((o) => o[2] === c).length).join(':')}` : '')
}
