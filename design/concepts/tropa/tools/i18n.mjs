// Что ещё не переведено: node tools/i18n.mjs en [content|world|manual|ui] [--list] [--limit 200]
// Проверяет и сами переводы: подстановки {k}, число форм через |, оставшуюся кириллицу, лишние ключи.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
const root = new URL('..', import.meta.url), rd = f => readFileSync(new URL(f, root), 'utf8'), [lang, only] = process.argv.slice(2).filter(a => !a.startsWith('--')), list = process.argv.includes('--list'), k = process.argv.indexOf('--limit'), limit = k > 0 ? +process.argv[k + 1] : 1e9
if (!['en', 'zh'].includes(lang)) { console.log('node tools/i18n.mjs en|zh [content|world|manual|ui] [--list]'); process.exit(1) }
const RU = /[А-Яа-яЁё]/, walk = (x, out) => { if (typeof x === 'string') { if (RU.test(x)) out.add(x) } else if (x && typeof x === 'object') Object.values(x).forEach(v => walk(v, out)); return out }
const T = { themes: { get: () => ({ colors: {} }) }, on() { }, state: { done: {}, notes: [], beat: {} }, img: () => '' }, w = { Tropa: T }; const load = f => new Function('window', 'Tropa', 'document', rd(f))(w, T, {})
load('js/data/content.js'); load('js/data/manual.js'); load('js/data/world.js'); load('js/data/topics.js')
const src = { content: walk(w.TropaContent, new Set()), world: walk([T.people, T.districts, T.stories, T.topics, T.topicGroups], new Set()), manual: walk(w.TropaManual, new Set()), ui: new Set() }
const files = ['js/core', 'js/ui', 'themes', 'scenes'].flatMap(d => readdirSync(new URL(d + '/', root)).filter(f => f.endsWith('.js') && !f.startsWith('_')).map(f => `${d}/${f}`))
const un = s => s.replace(/\\u([\da-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1')
for (const f of files) { const s = rd(f); for (const m of s.matchAll(/\b[te]\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\$]|\\.)*)`)/g)) { const x = un(m[1] ?? m[2] ?? m[3]); if (RU.test(x)) src.ui.add(x) } // имена разделов, тем, досок, камней и сцен лежат в полях name, when, t
  for (const m of s.matchAll(/\b(?:name|when|note|about|label|title)\s*:\s*'((?:[^'\\]|\\.)*)'/g)) if (RU.test(m[1])) src.ui.add(un(m[1])) }
if (existsSync(new URL('themes/districts.js', root))) for (const f of ['themes/districts.js', 'themes/boards.js', 'themes/stones.js']) for (const m of rd(f).matchAll(/'((?:[^'\\\n]|\\.)*[А-Яа-яЁё](?:[^'\\\n]|\\.)*)'/g)) src.ui.add(un(m[1]))
for (const p of ['content', 'world', 'manual']) for (const s of src[p]) src.ui.delete(s); for (const s of src.content) { src.world.delete(s); src.manual.delete(s) } for (const s of src.world) src.manual.delete(s)
const dict = {}, where = {}; for (const p of Object.keys(src)) { const f = `js/i18n/${lang}/${p}.js`; if (existsSync(new URL(f, root))) new Function('Tropa', rd(f))({ i18n: { add(l, d) { for (const [a, b] of Object.entries(d)) { dict[a] = b; where[a] = p } } } }) }
let bad = 0; const all = new Set(Object.values(src).flatMap(s => [...s])), holes = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter((x, i, a) => a.indexOf(x) === i).sort().join()
for (const [a, b] of Object.entries(dict)) { const why = holes(a) !== holes(b) ? 'подстановки' : RU.test(b) ? 'кириллица' : !b.trim() ? 'пусто' : a.includes('|') && b.split('|').length !== (lang === 'en' ? 2 : 1) ? `форм должно быть ${lang === 'en' ? 2 : 1}` : ''; if (why) { bad++; if (bad < 40) console.log(`  !! ${why}: ${a} → ${b}`) } }
for (const p of Object.keys(src)) { if (only && p !== only) continue; const miss = [...src[p]].filter(s => !(s in dict)); console.log(`${lang} ${p}: всего ${src[p].size}, не переведено ${miss.length}`); if (list) miss.slice(0, limit).forEach(s => console.log(JSON.stringify(s))) }
const extra = Object.keys(dict).filter(a => !all.has(a)); if (extra.length) console.log(`лишних ключей: ${extra.length}${list ? '\n' + extra.map(x => `  ${where[x]}: ${x}`).join('\n') : ''}`); if (bad) console.log('ошибок в переводах:', bad)
