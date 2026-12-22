// Импорт задач из официальной копии Sensei's Library.
// node curriculum/import-problems.mjs <каталог senseis-library>
import { writeFileSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { open } from './senseis-lib.mjs'

const root = process.argv[2]
if (!root) throw new Error('Укажите каталог распакованной копии')
const sl = open(root)

// префикс страницы: [тема, ступень программы, с которой задачи уместны]
const families = {
  introexercise: ['захват', 0], ladderexercise: ['лестница', 1], snapbackproblem: ['обратный захват', 1],
  beginnerexercise: ['жизнь и смерть', 2], capturingraceexercise: ['гонка дыханий', 2], shapeproblem: ['форма', 3],
  kyuexercise: ['жизнь и смерть', 3], tsumegofromgames: ['жизнь и смерть из партий', 4], miaiexercise: ['миаи', 5],
  fusekiexercise: ['дебют', 4], invasionproblem: ['вторжение', 4], tenukiexercise: ['сыграть в другом месте', 4],
  beginnersendgameexercise: ['эндшпиль', 4], endgameproblem: ['эндшпиль', 5], underthestonesproblem: ['ход под снятые камни', 5],
  gokyoshumyosection: ['классика: Гокё Сюмё', 5], xuanxuanqijingproblem: ['классика: Сюаньсюань цицзин', 6],
  shikatsumyokitsumegoseries: ['классика: Сикацу мёки', 5], leatherscrollproblem: ['классика: Кожаный свиток', 6],
  gokyoseimyovolume: ['классика: Гокё Сэймё', 5], igohatsuyoronproblem: ['классика: Хацуёрон', 6],
}
// Темы берём из ссылок на странице задачи и ответа: их поставили авторы.
const tags = {
  ladder: 'лестница', ladders: 'лестница', net: 'сеть', geta: 'сеть', snapback: 'обратный захват', connectanddie: 'нельзя соединиться', oiotoshi: 'нельзя соединиться',
  doubleatari: 'двойное атари', throwin: 'вброс', horikomi: 'вброс', placement: 'ход внутрь', oki: 'ход внутрь', nakade: 'накадэ', hane: 'ханэ', descent: 'спуск', sagari: 'спуск',
  falseeye: 'ложный глаз', shortageofliberties: 'нехватка дыханий', damezumari: 'нехватка дыханий', bulkyfive: 'громоздкая пятёрка', rabbitysix: 'цветочная шестёрка',
  bentfourinthecorner: 'изогнутая четвёрка в углу', bentfourinthecornerisdead: 'изогнутая четвёрка в углу', seki: 'сэки', ko: 'ко', lgroup: 'группа L', l1group: 'группа L+1', jgroup: 'группа J', tripodgroup: 'тренога', carpenterssquare: 'квадрат плотника',
  capturingrace: 'гонка дыханий', semeai: 'гонка дыханий', approachmove: 'подводящий ход', miai: 'миаи', wedge: 'клин', clamp: 'зажим', sacrifice: 'жертва', underthestones: 'под снятые камни', vitalpoint: 'жизненный пункт',
  '12point': 'пункт 2-1', '21point': 'пункт 2-1', threeinarow: 'тройка', unsettledthree: 'тройка', straightthree: 'тройка', bentthree: 'тройка', cranesnesttesuji: 'журавлиное гнездо', cranesnest: 'журавлиное гнездо', monkeyjump: 'прыжок обезьяны', underneathattachment: 'касание снизу', sixdiebuteightlive: 'ряд на второй линии',
}
const bad = /fail|wrong|mistake|inferior|error|refut|incorrect|bad|doesn|not work|attempt/i

// Проверка ходов настоящими правилами: занято, самоубийство, простое ко.
function legal(d, moves) {
  const n = d.size, g = new Map([...d.black.map((p) => [p, 'B']), ...d.white.map((p) => [p, 'W'])])
  const nb = (p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [p.charCodeAt(0) - 97 + a, p.charCodeAt(1) - 97 + b])
    .filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n).map(([x, y]) => String.fromCharCode(97 + x, 97 + y))
  const group = (p) => { const s = new Set([p]), st = [p]; let lib = 0; while (st.length) for (const q of nb(st.pop())) { if (!g.has(q)) lib++; else if (g.get(q) === g.get(p) && !s.has(q)) { s.add(q); st.push(q) } } return { s, lib } }
  if ([...g.keys()].some((p) => !group(p).lib)) return false
  let ko = null
  for (const [c, p] of moves) {
    if (!p) { ko = null; continue }
    if (g.has(p) || p === ko) return false
    g.set(p, c)
    const cap = []
    for (const q of nb(p)) if (g.has(q) && g.get(q) !== c) { const r = group(q); if (!r.lib) for (const s of r.s) { g.delete(s); cap.push(s) } }
    const own = group(p); if (!own.lib) return false
    ko = cap.length === 1 && own.s.size === 1 && own.lib === 1 ? cap[0] : null
  }
  return true
}

const same = (a, b) => a.size === b.size && [...a.black].sort().join() === [...b.black].sort().join() && [...a.white].sort().join() === [...b.white].sort().join()
const stat = {}, out = [], seen = new Map()
for (const key of [...sl.index.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
  const fam = Object.keys(families).find((f) => new RegExp(`^${f}\\d`).test(key))
  if (!fam || key.includes('-')) continue
  const s = (stat[fam] ??= { страниц: 0, 'без ответа': 0, 'иная позиция': 0, 'недопустимо': 0, повтор: 0, взято: 0 })
  s.страниц++
  const page = sl.page(key), first = page.blocks.find((b) => b.d && !b.d.moves.length && b.d.black.length && b.d.white.length)
  const solKeys = [...sl.index.keys()].filter((k) => k.startsWith(`${key}-solution`))
  const diagrams = solKeys.flatMap((k) => sl.page(k).blocks).filter((b) => b.d?.moves.length)
  if (!first || !diagrams.length) { s['без ответа']++; continue }
  const match = diagrams.filter((b) => same(b.d, first.d))
  if (!match.length) { s['иная позиция']++; continue }
  const lines = match.filter((b) => legal(first.d, b.d.moves))
  const good = lines.filter((b) => !bad.test(b.caption))
  const toMove = good[0]?.d.moves[0][0]
  if (!good.length) { s['недопустимо']++; continue }
  const id = [first.d.black.toSorted().join(''), first.d.white.toSorted().join(''), toMove].join('|')
  if (seen.has(id)) { s.повтор++; continue }
  seen.set(id, key); s.взято++
  const line = (b) => ({ caption: b.caption, moves: b.d.moves.map((m) => m[0] + m[1]).join(' ') })
  out.push({
    id: key, topic: families[fam][0], stage: families[fam][1], title: page.title, difficulty: page.diff, source: `https://senseis.xmp.net/?${page.title.replace(/[^A-Za-z0-9]/g, '')}`,
    tags: [...new Set([page, ...solKeys.map((k) => sl.page(k))].flatMap((p) => [...p.links]).map((l) => tags[l]).filter(Boolean))],
    size: first.d.size, toMove, black: first.d.black.join(' '), white: first.d.white.join(' '), labels: first.d.labels.join(' '), task: first.caption,
    answers: good.filter((b) => b.d.moves[0][0] === toMove).map(line), refuted: lines.filter((b) => bad.test(b.caption)).map(line),
  })
}
writeFileSync(new URL('senseis/problems.json', import.meta.url), '[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n')
copyFileSync(join(root, 'Copyright'), new URL('senseis/LICENSE', import.meta.url))
console.table(stat)
const wrong = out.filter((o) => o.source.split('?')[1].toLowerCase() !== o.id)
if (wrong.length) throw new Error(`адрес не совпал: ${wrong.slice(0, 5).map((o) => o.id + ' ' + o.source)}`)
const count = {}
out.forEach((o) => o.tags.forEach((t) => (count[t] = (count[t] ?? 0) + 1)))
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(', '), '| без темы', out.filter((o) => !o.tags.length).length)
console.log('взято', out.length, '| с показанной ошибкой', out.filter((o) => o.refuted.length).length, '| без ссылки', out.filter((o) => !o.source).length, '| по ступеням', [0, 1, 2, 3, 4, 5, 6].map((n) => out.filter((o) => o.stage === n).length).join(' '))
