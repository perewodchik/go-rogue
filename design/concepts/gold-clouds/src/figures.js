// Люди и звери: тушь, плоская краска, «глаз-черта и нос-крючок», как в старых свитках.
import { T } from './gfx.js';
const INK = '#2b211c', SKIN = '#f0d9bb';
export const PIG = { shu: '#c14a30', ai: '#2f4f78', kon: '#22334f', gofun: '#f3ecdd', matsu: '#4f7a5f', ukon: '#d9a441', fuji: '#7b6a96', cha: '#7a5238', nezu: '#8f8c84', momo: '#d98e86', kusa: '#8ea35f', sumi: '#3a322e' };
const P = (c, d, f, w = 3) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(p); } };
const clip = (c, d, fn) => { c.save(); c.clip(new Path2D(d)); fn(); c.restore(); };
function pattern(c, kind, col, x0, y0, x1, y1, s = 12) {
  c.strokeStyle = c.fillStyle = col; c.lineWidth = s * .14; c.beginPath();
  if (kind === 'stripe') for (let x = x0; x < x1; x += s) { c.moveTo(x, y0); c.lineTo(x, y1); }
  if (kind === 'check') { for (let x = x0; x < x1; x += s) { c.moveTo(x, y0); c.lineTo(x, y1); } for (let y = y0; y < y1; y += s) { c.moveTo(x0, y); c.lineTo(x1, y); } }
  if (kind === 'wave') for (let y = y0, r = 0; y < y1; y += s * .5, r++) for (let x = x0 - (r % 2) * s * .5; x < x1 + s; x += s) for (const q of [.48, .28]) { c.moveTo(x + s * q, y); c.arc(x, y, s * q, 0, Math.PI, true); }
  if (kind === 'cross') for (let y = y0, r = 0; y < y1; y += s, r++) for (let x = x0 + (r % 2) * s * .5; x < x1; x += s) { c.moveTo(x - s * .16, y); c.lineTo(x + s * .16, y); c.moveTo(x, y - s * .16); c.lineTo(x, y + s * .16); }
  c.stroke(); c.beginPath();
  if (kind === 'dot') for (let y = y0, r = 0; y < y1; y += s, r++) for (let x = x0 + (r % 2) * s * .5; x < x1; x += s) { c.moveTo(x + s * .14, y); c.arc(x, y, s * .14, 0, 7); }
  c.fill();
}
function face(c, x, y, r, o = {}) { // лицо вполоборота
  c.lineWidth = r * .09; c.strokeStyle = INK; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - r * .52, y + r * .02); c.quadraticCurveTo(x - r * .32, y - r * .1, x - r * .12, y + r * .04); c.moveTo(x + r * .24, y + r * .04); c.quadraticCurveTo(x + r * .42, y - r * .1, x + r * .6, y + r * .02); c.stroke();
  c.beginPath(); c.moveTo(x + r * .08, y + r * .08); c.lineTo(x - r * .04, y + r * .38); c.lineTo(x + r * .12, y + r * .4); c.stroke();
  c.lineWidth = r * .12; c.strokeStyle = '#a8412c'; c.beginPath(); c.moveTo(x - r * .04, y + r * .64); c.lineTo(x + r * .18, y + r * .62); c.stroke(); c.lineCap = 'butt';
}
export function person(c, o) {
  c.save(); c.lineJoin = 'round'; if (o.flip) { c.translate(120, 0); c.scale(-1, 1); } const k = o.small || 1; if (k !== 1) { c.translate(60 * (1 - k), 196 * (1 - k)); c.scale(k, k); }
  const it = o.item || '', long = !o.short;
  if (it === 'yoke') { P(c, 'M2 74 Q60 58 118 74 L118 79 Q60 64 2 79Z', PIG.cha); for (const x of [2, 90]) { P(c, `M${x + 13} 78 L${x + 2} 128 M${x + 13} 78 L${x + 24} 128`, null, 2); P(c, `M${x} 126 H${x + 27} L${x + 23} 158 H${x + 4}Z`, '#c9a262'); } }
  if (it === 'box') P(c, 'M22 58 H54 V122 H22Z M22 78 H54 M22 98 H54', '#a87845');
  // ноги
  if (long) { P(c, 'M46 184 h13 v8 h-15z M64 184 h13 l3 8 h-16z', PIG.gofun, 2.5); } else { const w = o.walk ? 9 : 0; P(c, `M50 128 L${46 - w} 188 h12 L64 132Z`, o.legs || SKIN, 2.5); P(c, `M62 128 L${66 + w} 188 h12 L78 130Z`, o.legs || SKIN, 2.5); P(c, `M${42 - w} 188 h18 v5 h-18z M${64 + w} 188 h18 v5 h-18z`, '#b48a4c', 2); }
  const body = long ? 'M42 68 Q60 60 80 68 L88 112 L92 186 Q62 192 34 186 L38 112Z' : 'M40 68 Q60 60 82 68 L88 136 Q62 142 36 136Z';
  P(c, body, o.robe); if (o.pat) { clip(c, body, () => pattern(c, o.pat, o.patc || PIG.gofun, 28, 62, 96, 192, o.ps || 11)); P(c, body, null); }
  if (long) P(c, 'M62 120 Q56 150 58 188', null, 2.5);
  P(c, 'M50 66 L62 92 L72 66', o.under || PIG.gofun, 2.5); P(c, long ? 'M39 106 H87 L88 121 H38Z' : 'M39 112 H86 L87 121 H38Z', o.obi || PIG.sumi, 2.5);
  // рукава
  if (it === 'tray' || it === 'bundle' || it === 'lantern' || it === 'scroll' || it === 'rod' || it === 'umbrella' || it === 'fan') { P(c, 'M44 72 Q28 92 34 112 L58 116 L62 98 L54 92Z', o.robe); P(c, 'M78 72 Q98 88 92 112 L70 116 L64 100 L72 92Z', o.robe); P(c, 'M58 100 h14 v11 h-14z', SKIN, 2.5); }
  else { P(c, 'M42 70 Q24 96 30 128 L48 128 L52 96Z', o.robe); P(c, 'M80 70 Q100 94 95 128 L76 128 L72 96Z', o.robe); }
  // голова
  P(c, 'M53 58 h16 v12 q-8 6 -16 0z', SKIN, 2.5); P(c, 'M42 42 Q42 20 61 20 Q80 20 80 42 Q80 64 61 66 Q42 64 42 42Z', SKIN); face(c, 60, 44, 17);
  const hc = o.hairc || INK, h = o.hair || 'top';
  if (h === 'top') P(c, 'M41 44 Q38 20 61 17 Q84 20 81 44 Q78 30 66 28 Q50 26 45 32Z M56 18 Q52 6 64 5 Q72 8 66 18Z', hc, 2);
  if (h === 'bun') P(c, 'M40 48 Q34 18 61 16 Q88 18 82 48 Q80 32 61 28 Q44 32 40 48Z M50 17 Q48 3 62 3 Q76 4 72 17Z', hc, 2);
  if (h === 'bob') P(c, 'M38 60 Q34 16 61 16 Q88 16 84 60 L76 60 Q80 38 74 34 H48 Q44 40 46 60Z', hc, 2);
  if (h === 'bald') P(c, 'M41 46 Q40 38 44 34 M81 46 Q82 38 78 34', null, 2.5);
  if (h === 'cloth') P(c, 'M40 40 Q40 15 61 15 Q82 15 82 40 Q62 30 40 40Z M80 34 l12 4 -9 7z', o.hatc || PIG.gofun);
  if (h === 'tail') P(c, 'M41 44 Q38 20 61 17 Q84 20 81 44 Q78 30 66 28 Q50 26 45 32Z M64 18 Q86 4 96 34 Q86 24 72 24Z', hc, 2);
  if (h === 'beard') { P(c, 'M41 46 Q38 34 44 30 M81 46 Q84 34 78 30', null, 2.5); P(c, 'M50 60 Q61 66 72 60 Q70 84 60 88 Q52 82 50 60Z', '#e9e4da', 2.5); }
  if (o.hat === 'kasa') { P(c, 'M18 36 Q60 4 104 36 Q60 46 18 36Z', '#d8b468'); P(c, 'M61 17 L40 38 M61 17 L52 41 M61 17 L70 41 M61 17 L84 38', null, 1.4); }
  if (it === 'tray') { P(c, 'M34 100 H90 L86 110 H38Z', '#b98a50'); P(c, 'M42 100 q8 -12 18 -2 q8 -10 20 2z', '#7f9fb0', 2.5); }
  if (it === 'bundle') P(c, 'M36 92 q26 -20 54 0 v24 h-54z M36 104 H90', o.itemc || PIG.fuji);
  if (it === 'lantern') { P(c, 'M88 104 V122', null, 3); P(c, 'M78 122 h20 q8 14 0 28 h-20 q-8 -14 0 -28z M74 131 h28 M74 141 h28', '#f0c36a', 2.5); }
  if (it === 'scroll') { P(c, 'M46 100 h34 v26 h-34z', PIG.gofun, 2.5); P(c, 'M52 108 h20 M52 114 h22 M52 120 h16', null, 1.5); }
  if (it === 'rod') { P(c, 'M66 108 L116 20', null, 4); P(c, 'M116 20 Q120 90 112 150', null, 1.5); }
  if (it === 'umbrella') { P(c, 'M64 112 L64 4', null, 4); P(c, 'M6 26 Q62 -22 118 26 Q92 18 62 20 Q32 18 6 26Z', o.itemc || PIG.shu); P(c, 'M62 -2 L34 20 M62 -2 L62 20 M62 -2 L92 20', null, 1.6); }
  if (it === 'fan') { P(c, 'M66 104 L84 72 Q100 78 104 94Z', PIG.gofun, 2.5); }
  if (it === 'hoop') { c.beginPath(); c.arc(98, 164, 24, 0, 7); c.lineWidth = 4; c.strokeStyle = PIG.cha; c.stroke(); P(c, 'M88 124 L98 144', null, 3); }
  if (it === 'broom') { P(c, 'M92 60 V150', PIG.cha, 4); P(c, 'M92 146 L78 190 H108Z M92 150 L88 190 M92 150 L98 190', '#c9a262', 2.5); }
  if (it === 'saw') P(c, 'M30 122 L4 150 L14 160 L42 130Z', '#aab2b2', 2.5);
  if (it === 'saddle') { }
  c.restore();
}
export function sumo(c, o) { c.save(); if (o.flip) { c.translate(120, 0); c.scale(-1, 1); } P(c, 'M36 140 L18 188 H42 L58 150Z M84 140 L100 188 H76 L62 150Z', SKIN); P(c, 'M30 84 Q60 66 92 84 Q104 118 88 146 Q60 156 34 146 Q18 118 30 84Z', SKIN); P(c, 'M30 126 Q60 140 92 126 L90 146 Q60 156 32 146Z', o.robe); P(c, 'M34 88 Q10 100 20 134 L34 130 Q30 108 44 100Z M88 88 Q112 98 110 122 L96 126 Q94 110 80 102Z', SKIN); P(c, 'M46 50 Q46 30 61 30 Q78 30 78 50 Q78 72 62 73 Q46 72 46 50Z', SKIN); face(c, 61, 52, 15); P(c, 'M45 50 Q42 28 61 27 Q82 28 79 50 Q74 36 61 36 Q50 36 45 50Z M56 28 Q54 16 66 17 Q70 24 64 29Z', INK, 2); c.restore(); }
const beasts = {
  cat: c => { P(c, 'M34 192 Q22 160 40 142 Q52 132 70 142 Q92 152 88 192Z', '#f3ecdd'); P(c, 'M66 146 Q90 154 88 178 L72 170Z', '#c9833c', 2.5); P(c, 'M30 128 L30 108 L42 116 H54 L66 107 L67 128 Q64 146 48 146 Q32 146 30 128Z', '#f3ecdd'); P(c, 'M54 116 L66 107 L67 126Z', '#3a322e', 2); P(c, 'M88 190 Q112 184 104 160 Q100 152 96 162 Q100 176 84 178Z', '#c9833c', 2.5); P(c, 'M38 128 h7 M53 128 h7 M47 134 l3 3 3 -3', null, 2.5); },
  dog: c => { P(c, 'M26 192 V158 Q24 136 50 138 L84 140 Q98 142 96 192 H84 V168 H42 V192Z', '#d9a05a'); P(c, 'M18 130 L20 110 L32 118 L46 110 L50 130 Q48 148 34 150 L14 142Z', '#d9a05a'); P(c, 'M94 146 Q114 130 104 118 Q92 116 90 138Z', '#f3ecdd', 2.5); P(c, 'M26 128 h6 M40 128 h5 M14 140 l7 0', null, 3); },
  heron: c => { P(c, 'M58 150 L54 194 M68 150 L72 194', null, 3); P(c, 'M34 132 Q52 108 84 122 L112 150 Q80 160 52 152 Q34 146 34 132Z', '#f3ecdd'); P(c, 'M80 128 L112 150 L78 148Z', '#3a322e', 2); P(c, 'M42 134 Q20 112 36 92 Q46 78 34 70 L4 74 L30 62 Q52 60 52 82 Q50 98 44 106 Q46 118 56 122Z', '#f3ecdd'); P(c, 'M32 64 Q50 56 62 70', null, 3); P(c, 'M4 74 L30 64 L30 71Z', '#c99a3c', 2); },
  horse: c => { P(c, 'M30 192 V146 Q28 112 60 114 L92 114 Q112 116 110 192 H98 V156 H46 V192Z', '#8a5a3a'); P(c, 'M34 138 L22 84 L4 92 L2 78 L20 58 L30 52 L34 62 Q50 72 56 116Z', '#8a5a3a'); P(c, 'M30 52 Q52 62 60 116 Q48 92 34 66Z', '#2b211c', 2); P(c, 'M52 112 H90 V138 H52Z', '#c14a30'); P(c, 'M54 92 H88 V114 H54Z M54 102 H88', '#c9a262'); P(c, 'M108 122 Q122 138 114 172', null, 5); P(c, 'M14 76 h5', null, 3); },
  duck: c => { P(c, 'M20 180 Q22 158 52 162 Q66 164 78 152 Q78 134 94 134 Q106 136 104 148 L116 154 L102 158 Q104 188 62 190 Q28 192 20 180Z', '#e8dfca'); P(c, 'M78 148 Q78 134 94 134 Q106 136 104 148Z', '#4f7a5f', 2.5); P(c, 'M34 172 Q56 164 76 178 Q56 188 34 172Z', '#8f8c84', 2.5); },
  crow: c => { P(c, 'M24 168 Q40 140 70 144 Q74 124 92 128 L112 138 L94 144 Q92 172 62 178 L20 190Z', '#322a30'); P(c, 'M62 178 v14 M72 176 v16', null, 3); },
};
const CAST = { // мимолётные жители
  traveler: { robe: PIG.ai, hat: 'kasa', short: 1, legs: PIG.kon, item: 'box', walk: 1 }, porter: { robe: PIG.ukon, short: 1, item: 'yoke', hair: 'cloth', walk: 1 }, lady: { robe: PIG.momo, pat: 'cross', item: 'umbrella', hair: 'bun', obi: PIG.matsu }, monk: { robe: PIG.sumi, hair: 'bald', under: PIG.gofun, obi: PIG.cha }, fisher: { robe: PIG.nezu, hat: 'kasa', short: 1, item: 'rod' }, fishwife: { robe: PIG.kon, pat: 'stripe', patc: '#7d93b4', item: 'tray', hair: 'cloth', short: 1, walk: 1 },
  girl: { robe: PIG.shu, pat: 'dot', hair: 'bob', small: .74, obi: PIG.ukon }, boy: { robe: PIG.matsu, hair: 'top', small: .72, short: 1, item: 'hoop', walk: 1 }, carp: { robe: PIG.ai, short: 1, item: 'saw', hair: 'cloth', legs: PIG.gofun }, sweeper: { robe: PIG.cha, item: 'broom', hair: 'beard' }, reader: { robe: PIG.fuji, item: 'scroll', hair: 'top' }, lamp: { robe: PIG.kon, item: 'lantern', hair: 'cloth', hatc: PIG.shu, short: 1, walk: 1 }, dyer: { robe: PIG.gofun, pat: 'wave', patc: PIG.ai, item: 'bundle', itemc: PIG.ai, hair: 'cloth', short: 1 }, merchant: { robe: PIG.matsu, pat: 'check', patc: '#86a88f', item: 'bundle', itemc: PIG.shu, hair: 'top' }, fan: { robe: PIG.gofun, pat: 'stripe', patc: PIG.shu, item: 'fan', hair: 'bun', obi: PIG.shu }, nurse: { robe: PIG.kusa, item: 'bundle', itemc: PIG.gofun, hair: 'bun' }, runner: { robe: PIG.shu, short: 1, hair: 'cloth', walk: 1, item: 'box' },
  mika: { robe: PIG.shu, pat: 'dot', hair: 'bob', small: .78, obi: PIG.ukon }, goro: { robe: PIG.cha, hair: 'beard', obi: PIG.gofun, item: 'fan' }, toma: { robe: PIG.ai, pat: 'wave', patc: '#7d93b4', short: 1, hair: 'cloth', item: 'box', legs: PIG.gofun, walk: 1 }, fumi: { robe: PIG.fuji, pat: 'cross', patc: '#d8cfe4', hair: 'bun', item: 'bundle', itemc: PIG.shu, obi: PIG.ukon }, nao: { robe: PIG.matsu, hair: 'tail', obi: PIG.gofun, item: 'scroll' }, hero: { robe: '#e6dfcf', pat: 'stripe', patc: '#b9ad95', hat: 'kasa', obi: PIG.shu, item: 'box', short: 1, legs: PIG.kon, walk: 1 },
};
export const NAMES = [...Object.keys(CAST), 'sumoA', 'sumoB', ...Object.keys(beasts)];
export function atlas() {
  const cols = 8, rows = Math.ceil(NAMES.length / cols), w = 180, h = 312, cv = document.createElement('canvas'); cv.width = cols * w; cv.height = rows * h; const c = cv.getContext('2d'); const rect = {};
  NAMES.forEach((n, i) => { const x = (i % cols) * w, y = (i / cols | 0) * h; c.save(); c.translate(x + 0, y + 6); c.scale(w / 120, w / 120); if (CAST[n]) person(c, CAST[n]); else if (n.startsWith('sumo')) sumo(c, { robe: n === 'sumoA' ? PIG.ai : PIG.shu, flip: n === 'sumoB' }); else beasts[n](c); c.restore(); rect[n] = [x / cv.width, 1 - (y + h) / cv.height, w / cv.width, h / cv.height]; });
  const t = new T.CanvasTexture(cv); t.anisotropy = 4; return { tex: t, rect, canvas: cv };
}

// ---- соперник за доской: крупно, сидя ----
export function sitter(name, mood = 'calm') {
  const cv = document.createElement('canvas'); cv.width = 900; cv.height = 760; const c = cv.getContext('2d'); c.lineJoin = 'round'; c.lineCap = 'round'; const L = 7;
  const o = { mika: { robe: PIG.shu, pat: 'dot', patc: '#f0d3b8', obi: PIG.ukon, k: .8 }, goro: { robe: PIG.cha, pat: 'stripe', patc: '#94694a', obi: PIG.gofun, k: 1.02 }, toma: { robe: PIG.ai, pat: 'wave', patc: '#6d87ab', obi: PIG.gofun, k: .98 }, fumi: { robe: PIG.fuji, pat: 'cross', patc: '#cfc4de', obi: PIG.ukon, k: .96 }, nao: { robe: PIG.matsu, pat: 'check', patc: '#6a9179', obi: PIG.gofun, k: .92 } }[name];
  c.translate(450, 756); c.scale(o.k, o.k);
  const D = (d, f, w = L) => P(c, d, f, w);
  // колени и подол
  const lap = 'M-300 0 Q-350 -110 -210 -150 L210 -150 Q350 -110 300 0Z', torso = 'M-128 -392 Q0 -440 128 -392 Q176 -290 158 -128 L-158 -128 Q-176 -290 -128 -392Z', sl = 'M-126 -390 Q-262 -330 -286 -150 Q-290 -92 -196 -88 L-66 -96 Q-46 -128 -92 -150 Q-118 -236 -96 -310Z', sr = 'M126 -390 Q262 -330 286 -150 Q290 -92 196 -88 L66 -96 Q46 -128 92 -150 Q118 -236 96 -310Z';
  const cloth = d => { D(d, o.robe, 0); clip(c, d, () => pattern(c, o.pat, o.patc, -360, -440, 360, 10, 40)); D(d, null); };
  cloth(lap); D('M-20 -128 Q-60 -60 -30 0 M60 -128 Q90 -70 70 0', null, 5); cloth(torso);
  D('M-58 -414 L10 -286 L66 -414 Q0 -440 -58 -414Z', PIG.gofun); D('M-84 -408 Q-40 -330 34 -232 L16 -206 Q-70 -300 -112 -396Z M84 -408 Q56 -340 14 -272', name === 'toma' ? PIG.kon : o.robe); D('M-150 -210 Q0 -186 152 -210 L158 -140 Q0 -118 -158 -140Z', o.obi);
  cloth(sl); cloth(sr); D('M-92 -112 Q-60 -140 -22 -122 Q-6 -104 -34 -90 L-86 -88Z M92 -112 Q60 -140 22 -122 Q6 -104 34 -90 L86 -88Z', SKIN, 6);
  // шея и голова
  D('M-40 -470 H40 V-410 Q0 -372 -40 -410Z', SKIN, 6); const hy = -560; D(`M-104 ${hy - 20} Q-104 ${hy - 128} 0 ${hy - 132} Q104 ${hy - 128} 104 ${hy - 20} Q102 ${hy + 78} 40 ${hy + 116} Q0 ${hy + 134} -40 ${hy + 116} Q-102 ${hy + 78} -104 ${hy - 20}Z`, SKIN); D(`M-104 ${hy - 6} q-24 -8 -18 26 q6 28 26 20 M104 ${hy - 6} q24 -8 18 26 q-6 28 -26 20`, SKIN, 6);
  const eye = (x, m) => { c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); if (m === 'glad') { c.moveTo(x - 26, hy + 10); c.quadraticCurveTo(x, hy - 16, x + 26, hy + 10); } else { c.moveTo(x - 28, hy + 4); c.quadraticCurveTo(x, hy - 14, x + 28, hy + 4); } c.stroke(); if (m !== 'glad') { c.fillStyle = INK; c.beginPath(); c.arc(x + 2, hy + 3, 7, 0, 7); c.fill(); } c.lineWidth = 6; c.beginPath(); const b = m === 'think' ? 10 : 0; c.moveTo(x - 28, hy - 42 + (x < 0 ? 0 : b)); c.quadraticCurveTo(x, hy - 56 + b, x + 28, hy - 42 + (x < 0 ? b : 0)); c.stroke(); };
  eye(-46, mood); eye(46, mood); c.lineWidth = 6; c.beginPath(); c.moveTo(4, hy + 12); c.lineTo(-10, hy + 50); c.lineTo(8, hy + 54); c.stroke();
  c.strokeStyle = '#a8412c'; c.lineWidth = 9; c.beginPath(); if (mood === 'glad') { c.moveTo(-22, hy + 78); c.quadraticCurveTo(0, hy + 96, 24, hy + 78); } else { c.moveTo(-14, hy + 82); c.lineTo(16, hy + 81); } c.stroke();
  c.fillStyle = 'rgba(205,110,90,.16)'; for (const x of [-68, 68]) { c.beginPath(); c.ellipse(x, hy + 44, 24, 15, 0, 0, 7); c.fill(); }
  if (name === 'mika') { D(`M-122 ${hy + 92} Q-150 ${hy - 150} 0 ${hy - 156} Q150 ${hy - 150} 122 ${hy + 92} L88 ${hy + 86} Q108 ${hy - 20} 90 ${hy - 56} H-90 Q-108 ${hy - 20} -88 ${hy + 86}Z`, INK, 4); D(`M62 ${hy - 142} q34 -44 62 -10 q30 -2 18 34 q-34 12 -80 -24z`, PIG.ukon, 6); }
  if (name === 'goro') { D(`M-106 ${hy - 10} Q-128 ${hy - 60} -92 ${hy - 86} Q-88 ${hy - 40} -98 ${hy + 10}Z M106 ${hy - 10} Q128 ${hy - 60} 92 ${hy - 86} Q88 ${hy - 40} 98 ${hy + 10}Z`, '#ded8cc', 5); D(`M-52 ${hy + 66} Q0 ${hy + 58} 52 ${hy + 66} Q60 ${hy + 150} 6 ${hy + 210} Q-58 ${hy + 160} -52 ${hy + 66}Z M-16 ${hy + 82} h34`, '#ebe6da', 6); D(`M-60 ${hy - 40} q22 -14 40 0 M60 ${hy - 40} q-22 -14 -40 0`, '#ded8cc', 9); }
  if (name === 'toma') { D(`M-108 ${hy + 6} Q-140 ${hy - 160} 0 ${hy - 164} Q140 ${hy - 160} 108 ${hy + 6} L86 ${hy - 52} L52 ${hy - 40} L24 ${hy - 70} L-14 ${hy - 44} L-48 ${hy - 70} L-84 ${hy - 40}Z`, INK, 4); D(`M-114 ${hy - 62} Q0 ${hy - 98} 114 ${hy - 62} L112 ${hy - 88} Q0 ${hy - 126} -112 ${hy - 88}Z`, PIG.gofun, 6); D(`M110 ${hy - 76} l54 -30 -8 38 24 26 -58 -14z`, PIG.gofun, 6); }
  if (name === 'fumi') { D(`M-112 ${hy + 20} Q-156 ${hy - 156} 0 ${hy - 160} Q156 ${hy - 156} 112 ${hy + 20} Q100 ${hy - 60} 0 ${hy - 92} Q-100 ${hy - 60} -112 ${hy + 20}Z M-54 ${hy - 156} Q-62 ${hy - 226} 6 ${hy - 226} Q70 ${hy - 222} 56 ${hy - 154}Z`, '#4a4048', 4); D(`M-84 ${hy - 196} L96 ${hy - 172} L94 ${hy - 160} L-86 ${hy - 184}Z`, PIG.shu, 5); c.strokeStyle = INK; c.lineWidth = 4; for (const x of [-46, 46]) { c.beginPath(); c.arc(x, hy + 4, 36, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-10, hy); c.lineTo(10, hy); c.stroke(); }
  if (name === 'nao') { D(`M-108 ${hy + 16} Q-140 ${hy - 154} 0 ${hy - 160} Q140 ${hy - 154} 108 ${hy + 16} Q100 ${hy - 40} 62 ${hy - 72} L14 ${hy - 44} L-22 ${hy - 78} L-60 ${hy - 40} Q-96 ${hy - 30} -108 ${hy + 16}Z`, INK, 4); D(`M30 ${hy - 154} Q150 ${hy - 230} 186 ${hy - 60} Q196 ${hy + 40} 160 ${hy + 90} Q160 ${hy - 40} 100 ${hy - 120}Z`, INK, 4); D(`M34 ${hy - 160} l30 -16 14 26 -30 16z`, PIG.shu, 5); }
  const t = new T.CanvasTexture(cv); t.anisotropy = 8; return t;
}

// ---- моны: круглые знаки мест и людей ----
export function mon(kind, size = 64, col = '#2b211c', bg = null) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size * 2; const c = cv.getContext('2d'); c.scale(size / 50, size / 50); c.translate(50, 50); c.fillStyle = c.strokeStyle = col; c.lineJoin = c.lineCap = 'round';
  if (bg) { c.fillStyle = bg; c.beginPath(); c.arc(0, 0, 47, 0, 7); c.fill(); c.fillStyle = col; } c.lineWidth = 4.5; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.stroke(); const S = (d, w = 5) => { c.lineWidth = w; c.stroke(new Path2D(d)); }, F = d => c.fill(new Path2D(d)), dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, ring = (x, y, r, w = 5) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
  ({
    station: () => { F('M-28 -4 L0 -26 L28 -4Z'); S('M-20 2 V24 M20 2 V24 M0 2 V24', 7); }, well: () => { S('M-24 -12 H24 M-24 12 H24 M-12 -24 V24 M12 -24 V24', 7); }, mill: () => { ring(0, 0, 25); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.fillRect(-3, -31, 6, 26); c.restore(); } }, veranda: () => { S('M-26 -16 H26 M-26 0 H26 M-26 16 H26', 8); }, fish: () => { F('M-28 0 Q-6 -24 16 0 L30 -14 V14 L16 0 Q-6 24 -28 0Z'); c.globalCompositeOperation = 'destination-out'; dot(-14, -3, 3.5); }, carpenter: () => { F('M-26 -22 H2 V-4 H26 V22 H-2 V4 H-26Z'); }, daruma: () => { F('M0 -30 Q30 -26 28 4 Q26 30 0 30 Q-26 30 -28 4 Q-30 -26 0 -30Z'); c.globalCompositeOperation = 'destination-out'; dot(-10, -4, 8); dot(10, -4, 8); c.globalCompositeOperation = 'source-over'; dot(-10, -4, 3.5); }, sumo: () => { ring(0, 0, 27, 7); c.fillRect(-13, -9, 6, 18); c.fillRect(7, -9, 6, 18); }, bath: () => { S('M-16 -24 q-10 10 0 20 M0 -28 q-10 12 0 24 M16 -24 q-10 10 0 20', 6); F('M-28 4 H28 Q26 28 0 28 Q-26 28 -28 4Z'); },
    mika: () => { F('M0 -24 L8 -4 L30 -10 L12 8 L16 28 L0 14 L-16 28 L-12 8 L-30 -10 L-8 -4Z'); }, goro: () => { F('M-20 -6 H20 Q26 26 0 26 Q-26 26 -20 -6Z'); S('M-14 -8 Q0 -34 14 -8 M20 2 L31 -8', 6); }, toma: () => { S('M-28 -10 H10 Q24 -12 18 -24 M-28 4 H24 M-28 18 H4 Q18 18 12 30', 7); }, fumi: () => { ring(-9, -5, 14, 7); ring(9, -5, 14, 7); ring(0, 11, 14, 7); }, nao: () => { c.beginPath(); c.arc(-9, 0, 17, 0, 7); c.fill(); ring(12, 0, 15, 5); }, tree: () => { S('M0 26 V-4 M0 6 L-14 -6 M0 12 L14 0', 6); F('M-28 -8 Q-24 -28 0 -28 Q24 -28 28 -8 Q0 -16 -28 -8Z'); }, screen: () => { S('M-26 -18 L-9 -24 V20 L-26 26Z M-9 -24 L9 -18 V26 L-9 20 M9 -18 L26 -24 V20 L9 26', 5); }, book: () => { S('M-22 -24 H20 V24 H-22Z M-12 -24 V24', 6); S('M-2 -10 H12 M-2 2 H12', 5); }, bell: () => { F('M-20 2 Q-20 -24 0 -24 Q20 -24 20 2Z'); S('M0 4 V16', 3); F('M-8 14 H8 V30 H-8Z'); }, cup: () => { F('M-24 -8 H16 Q16 24 -4 24 Q-24 24 -24 -8Z'); S('M16 -2 Q32 0 14 14', 5); S('M-10 -28 q-8 8 0 14 M2 -28 q-8 8 0 14', 4); }, glass: () => { S('M-18 -27 H18 M-18 27 H18', 6); F('M-14 -24 H14 L2 0 L14 24 H-14 L-2 0Z'); }, fan: () => { F('M0 22 L-30 -8 Q0 -34 30 -8Z'); S('M0 22 V30', 6); c.globalCompositeOperation = 'destination-out'; S('M0 20 L-14 -18 M0 20 L0 -22 M0 20 L14 -18', 2.5); }, pass: () => { S('M-22 0 H18 M6 -14 L20 0 L6 14', 7); }, flag: () => { S('M-14 -28 V28', 6); F('M-11 -26 H22 L12 -13 L22 0 H-11Z'); }, back: () => { S('M22 0 H-18 M-6 -14 L-20 0 L-6 14', 7); }, eye: () => { S('M-28 0 Q0 -26 28 0 Q0 26 -28 0Z', 6); dot(0, 0, 8); }, inn: () => { S('M-26 -8 L0 -26 L26 -8', 7); dot(-10, 10, 9); ring(12, 10, 8, 5); },
  }[kind] || (() => dot(0, 0, 20)))(); return cv.toDataURL();
}
