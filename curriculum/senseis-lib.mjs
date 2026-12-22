// Чтение официальной копии Sensei's Library (страница SLSnapshot, распакованный каталог senseis-library).
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'

export function open(root) {
  const index = new Map()
  for (const d of readdirSync(join(root, 'pages'))) if (statSync(join(root, 'pages', d)).isDirectory())
    for (const f of readdirSync(join(root, 'pages', d))) index.set(f.slice(0, -5), join(root, 'pages', d, f))
  const key = (name) => decodeURIComponent(name).replaceAll('/', '-').toLowerCase()
  return { index, has: (n) => index.has(key(n)), page: (n) => parsePage(index.get(key(n)), n) }
}

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', middot: '·', '#39': "'" }
const decode = (s) => s.replace(/&(#?\w+);/g, (m, e) => entities[e] ?? (/^#\d+$/.test(e) ? String.fromCodePoint(+e.slice(1)) : m))
export const plain = (h) => decode(h.replace(/<img[^>]*alt=['"]([^'"]*)['"][^>]*>/g, '($1)').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

const xy = (s) => [s.charCodeAt(0) - 97, s.charCodeAt(1) - 97]
export function parseSgf(t) {
  const list = (k) => [...t.matchAll(new RegExp(`(?<![A-Z])${k}((?:\\s*\\[[^\\]]*\\])+)`, 'g'))].flatMap((m) => [...m[1].matchAll(/\[([^\]]*)\]/g)].map((x) => x[1]))
  const pts = (k) => list(k).flatMap((v) => {
    if (!v.includes(':')) return [v]
    const [[a, b], [c, d]] = v.split(':').map(xy), r = []
    for (let x = a; x <= c; x++) for (let y = b; y <= d; y++) r.push(String.fromCharCode(97 + x, 97 + y))
    return r
  }).filter((v) => /^[a-s]{2}$/.test(v))
  return {
    size: Number(list('SZ')[0] ?? 19), title: list('GN')[0] ?? '', url: list('PC')[0] ?? '',
    black: [...new Set(pts('AB'))], white: [...new Set(pts('AW'))],
    labels: [...new Set(list('LB'))], marks: [...new Set(['CR', 'SQ', 'TR', 'MA'].flatMap((k) => pts(k)))],
    moves: [...t.matchAll(/;\s*([BW])\[([a-s]{2}|)\]/g)].map((m) => [m[1], m[2]]),
  }
}

export function parsePage(file, name) {
  if (!file) return null
  const html = readFileSync(file, 'latin1')
  const title = plain(/<title>Sensei's Library: (.*?)<\/title>/s.exec(html)?.[1] ?? '')
  const diff = /<u>Difficulty<\/u>: <span class="link">(.*?)<\/span>/.exec(html)?.[1] ?? ''
  let body = html.slice(html.indexOf('id="pageheaders"') > 0 ? html.indexOf('id="pageheaders"') : html.indexOf('<h1'))
  body = body.replace(/<table id='toc'[\s\S]*?<\/table>/, '').replace(/<div class='sidebar[\s\S]*?<\/div>/g, '')
  body = body.replace(/<p>(?=\s*<(?:div|h[2-4]|table))/g, '') // незакрытый <p> перед первой диаграммой
  const end = body.search(/<div id="(?:footer|bottom)|<!-- end|<div class="(?:path|footer)/i)
  if (end > 0) body = body.slice(0, end)
  const blocks = []
  for (const m of body.matchAll(/<h([2-4])>([\s\S]*?)<\/h\1>|<div class='diagram'[^>]*><a href="([^"]+\.sgf)">[\s\S]*?<\/a>(?:<p>([\s\S]*?)<\/p>)?|<p>([\s\S]*?)<\/p>|<li>([\s\S]*?)(?=<li>|<\/ul>|<\/ol>)/g)) {
    if (m[2] !== undefined) blocks.push({ h: plain(m[2]) })
    else if (m[3]) {
      try { blocks.push({ d: parseSgf(readFileSync(join(dirname(file), m[3]), 'latin1')), caption: plain(m[4] ?? '') }) } catch { blocks.push({ broken: m[3] }) }
    } else { const t = plain(m[5] ?? m[6]); if (t) blocks.push({ p: t }) }
  }
  const links = new Set([...body.matchAll(/href=["'][^"']*?([\w-]+)\.html/g)].map((m) => m[1]))
  return { name, title, diff, blocks, links }
}

// Компактная схема: только занятая часть доски, ходы номерами (больше 9 — буквами).
export function ascii(d, pad = 1) {
  const g = new Map()
  d.black.forEach((p) => g.set(p, 'X')); d.white.forEach((p) => g.set(p, 'O'))
  d.moves.forEach(([, p], i) => p && !g.has(p) && g.set(p, i < 9 ? String(i + 1) : String.fromCharCode(65 + i - 9)))
  d.labels.forEach((l) => { const [p, t] = l.split(':'); if (!g.has(p)) g.set(p, t.toLowerCase()) })
  const ks = [...g.keys()].map(xy); if (!ks.length) return ''
  const near = (v, lo) => (lo ? (v <= 3 ? 0 : v - pad) : v >= d.size - 4 ? d.size - 1 : v + pad)
  const [x0, x1] = [near(Math.min(...ks.map((k) => k[0])), 1), near(Math.max(...ks.map((k) => k[0])), 0)]
  const [y0, y1] = [near(Math.min(...ks.map((k) => k[1])), 1), near(Math.max(...ks.map((k) => k[1])), 0)]
  const rows = []
  const edge = (l, r) => (x0 === 0 ? '+' : ' ') + '-'.repeat((x1 - x0) * 2 + 1) + (x1 === d.size - 1 ? '+' : ' ')
  if (y0 === 0) rows.push(edge())
  for (let y = y0; y <= y1; y++) rows.push((x0 === 0 ? '|' : ' ') + Array.from({ length: x1 - x0 + 1 }, (_, i) => g.get(String.fromCharCode(97 + x0 + i, 97 + y)) ?? '.').join(' ') + (x1 === d.size - 1 ? '|' : ''))
  if (y1 === d.size - 1) rows.push(edge())
  return rows.join('\n')
}
