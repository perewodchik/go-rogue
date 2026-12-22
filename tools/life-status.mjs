// Точный статус закрытых групп полным перебором.
// Запуск: node tools/life-status.mjs
//
// X — чёрные, статус которых ищем; O — окружение белых, считается живым; . — пустой пункт.
// W — белый камень внутри, который можно снять. За пределами схемы край доски. Белые выигрывают, если сняли все X исходной группы.
// Бесконечная игра и сэки считаются жизнью чёрных.
// Ко: считаем дважды, ко-угрозы (по три) есть то только у чёрных, то только у белых.
// Ограничение: бесконечный цикл засчитан как жизнь, поэтому фигурам с двойным ко
// и квадрату плотника 3×3 ответ этой программы пока не доверяем, их в списке нет.
// Каждое немедленное обратное взятие тратит одну угрозу. Если ответы разные, это ко.
import { fileURLToPath } from 'node:url';

const B = 1, W = 2, THREATS = 3;

export function solve(rows, koMaster) {
  const h = rows.length, w = rows[0].length;
  if (rows.some((r) => r.length !== w)) throw new Error('кривая схема');
  const id = new Map(), cells = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c !== 'O') { id.set(y * w + x, cells.length); cells.push(c); }
  }));
  const n = cells.length;
  const nb = [], safe = [];
  for (const [k] of id) {
    const x = k % w, y = (k / w) | 0, list = [];
    let s = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      if (rows[Y][X] === 'O') s = true; else list.push(id.get(Y * w + X));
    }
    nb.push(list); safe.push(s);
  }
  const target = cells.flatMap((c, i) => (c === 'X' ? [i] : []));

  const group = (b, i) => {
    const col = b[i], seen = new Set([i]), st = [i];
    let lib = false;
    while (st.length) {
      const p = st.pop();
      if (col === W && safe[p]) lib = true;
      for (const q of nb[p]) {
        if (b[q] === 0) lib = true;
        else if (b[q] === col && !seen.has(q)) { seen.add(q); st.push(q); }
      }
    }
    return { stones: [...seen], lib };
  };

  const play = (b, i, col) => {
    const c = b.slice(); c[i] = col;
    let cap = [];
    for (const q of nb[i]) if (c[q] === 3 - col) {
      const g = group(c, q);
      if (!g.lib) { g.stones.forEach((s) => (c[s] = 0)); cap.push(...g.stones); }
    }
    const own = group(c, i);
    if (!own.lib) return null;
    const ko = cap.length === 1 && own.stones.length === 1
      && nb[i].filter((q) => c[q] === 0).length === 1 && !(col === W && safe[i]) ? cap[0] : -1;
    return { b: c, ko };
  };

  const states = new Map(), info = [];
  const add = (b, turn, ko, pass, threats) => {
    const key = b.join('') + turn + '|' + ko + '|' + pass + '|' + threats;
    if (states.has(key)) return states.get(key);
    const s = info.length;
    states.set(key, s);
    info.push({ b, turn, ko, pass, threats, next: null, dead: target.every((t) => b[t] !== B) });
    return s;
  };
  const start = cells.map((c) => (c === 'X' ? B : c === 'W' ? W : 0));
  const roots = { B: add(start, B, -1, 0, THREATS), W: add(start, W, -1, 0, THREATS) };
  const pred = [];
  for (let s = 0; s < info.length; s++) {
    const t = info[s];
    t.next = [];
    if (t.dead || t.pass === 2) continue;
    t.next.push(add(t.b, 3 - t.turn, -1, t.pass + 1, t.threats));
    for (let i = 0; i < n; i++) if (t.b[i] === 0) {
      const retake = i === t.ko;
      if (retake && (t.turn !== koMaster || t.threats === 0)) continue;
      const r = play(t.b, i, t.turn);
      if (r) t.next.push(add(r.b, 3 - t.turn, r.ko, 0, t.threats - (retake ? 1 : 0)));
    }
    t.next = [...new Set(t.next)];
    for (const q of t.next) (pred[q] ??= []).push(s);
  }
  // Наименьшая неподвижная точка: «белые могут снять группу».
  const kill = new Uint8Array(info.length), left = info.map((t) => t.next.length), q = [];
  info.forEach((t, s) => { if (t.dead) { kill[s] = 1; q.push(s); } });
  while (q.length) {
    const s = q.pop();
    for (const p of pred[s] ?? []) if (!kill[p]) {
      if (info[p].turn === W || --left[p] === 0) { kill[p] = 1; q.push(p); }
    }
  }
  const xy = [...id.keys()].map((k) => [k % w, (k / w) | 0]);
  const moves = (col, good) => start.flatMap((c, i) => {
    const m = c === 0 && play(start, i, col);
    return m && good(kill[add(m.b, 3 - col, m.ko, 0, THREATS)]) ? [xy[i]] : [];
  });
  return {
    blackFirst: !kill[roots.B], whiteFirst: !kill[roots.W], states: info.length,
    saves: moves(B, (k) => !k), kills: moves(W, (k) => !!k),
  };
}

export function status(rows) {
  const b = solve(rows, B), w = solve(rows, W);
  const one = (k) => (b[k] === w[k] ? (b[k] ? 'жива' : 'мертва') : 'ко');
  const first = one('blackFirst'), second = one('whiteFirst');
  const name = second === 'жива' ? 'жива' : first === 'мертва' ? 'мертва'
    : first === 'жива' && second === 'мертва' ? 'решает ход' : 'ко';
  // Спасают и при угрозах только у белых, убивают и при угрозах только у чёрных.
  return { name, blackFirst: first, whiteFirst: second, saves: w.saves, kills: b.kills };
}

const row = (n, corner) => [
  corner ? 'O'.repeat(n + 2) : 'O'.repeat(n + 4),
  corner ? 'X'.repeat(n) + 'OO' : 'OO' + 'X'.repeat(n) + 'OO',
  corner ? '.'.repeat(n + 1) + 'O' : 'O' + '.'.repeat(n + 2) + 'O',
];

export const shapes = [
  ['Три в ряд', ['XXXXX', 'X...X', 'XXXXX'], 'решает ход'],
  ['Изогнутая тройка', ['XXXX', 'X..X', 'X.XX', 'XXXX'], 'решает ход'],
  ['Квадратная четвёрка', ['XXXX', 'X..X', 'X..X', 'XXXX'], 'мертва'],
  ['Четыре в ряд', ['XXXXXX', 'X....X', 'XXXXXX'], 'жива'],
  ['Изогнутая четвёрка (в центре)', ['XXXXX', 'X...X', 'XXX.X', 'XXXXX'], 'жива'],
  ['Зигзаг из четырёх', ['XXXXX', 'X..XX', 'XX..X', 'XXXXX'], 'жива'],
  ['Т-четвёрка (пирамида)', ['XXXXX', 'X...X', 'XX.XX', 'XXXXX'], 'решает ход'],
  ['Громоздкая пятёрка', ['XXXXX', 'X...X', 'X..XX', 'XXXXX'], 'решает ход'],
  ['Крест из пяти', ['XXXXX', 'XX.XX', 'X...X', 'XX.XX', 'XXXXX'], 'решает ход'],
  ['Пять в ряд', ['XXXXXXX', 'X.....X', 'XXXXXXX'], 'жива'],
  ['Цветочная шестёрка', ['XXXXX', 'XX.XX', 'X...X', 'X..XX', 'XXXXX'], 'решает ход'],
  ['Прямоугольная шестёрка (в центре)', ['XXXXX', 'X...X', 'X...X', 'XXXXX'], 'жива'],
  ...[5, 6, 8].map((n) => [`Ряд на второй линии у стороны: ${n}`, row(n, false), n < 8 ? 'мертва' : 'жива']),
  ...[3, 4, 5, 6].map((n) => [`Ряд на второй линии в углу: ${n}`, row(n, true), n < 5 ? 'мертва' : n === 5 ? 'решает ход' : 'жива']),
  ['Шестёрка 2×3 в углу, внешних дыханий нет', ['XXXXO', '...XO', '...XO'], 'решает ход'],
  ['Шестёрка 2×3 в углу, одно внешнее дыхание', ['XXXX.O', '...XOO', '...XOO'], 'ко'],
  ['Шестёрка 2×3 в углу, два внешних дыхания', ['XXXX.O', '...X.O', '...XOO'], 'жива'],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let bad = 0;
  for (const [title, rows, expected] of shapes) {
    const s = status(rows), ok = expected === s.name;
    if (!ok) bad++;
    console.log(`${ok ? '  ' : '!!'} ${title}: ${s.name} (ход чёрных: ${s.blackFirst}, ход белых: ${s.whiteFirst})${ok ? '' : `, ожидалось: ${expected}`}`);
  }
  console.log(bad ? `Расхождений: ${bad}` : `Проверено фигур: ${shapes.length}, расхождений нет`);
  process.exit(bad ? 1 : 0);
}
