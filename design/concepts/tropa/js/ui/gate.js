// Ворота в следующий район и сам переход.
// Дорога огибает ворота снизу и входит в них. В проёме виден следующий район, у закрытых ворот его прикрывает ткань.
// Переход вперёд: ткань поднимается, взгляд проходит в проём, рисунок следующего района растёт и становится верхом новой страницы.
// Назад то же самое в обратную сторону. Прыжок через несколько районов: короткая смена без полёта.
(() => {
  const T = window.Tropa, { $, el, esc, t } = T, D = T.draw;
  const isOpen = d => !!d.steps && T.isDone(d.steps.at(-1).id), vars = d => Object.entries(T.themes.get(d.id).colors).map(([k, v]) => `--${k}:${v}`).join(';');
  const cardW = f => f.phone ? Math.min(340, f.P - 32) : 300, beside = (q, f) => { const g = q.gate, a = g.x + g.s * (150 * g.z + 26); return !f.phone && f.W / 2 - 16 - Math.abs(a) >= cardW(f) && Math.sign(a) === g.s; };

  // Высота страницы вместе с воротами и карточкой.
  T.gateRoom = (q, f, next) => !next ? q.low : beside(q, f) ? q.low + 56 : q.low + (f.phone ? 330 : 356);

  const IMG = 204; // высота рисунка в проёме, ширина проёма 184, высота 186
  T.gate = (d, next, q, f) => {
    const g = q.gate, z = g.z, open = isOpen(d), boss = T.people[d.people.at(-1)], cut = T.lands[next.id].vista.cut, w = cardW(f), side = beside(q, f), c = T.themes.get(next.id).colors;
    const say = open ? t('Подпись получена, ворота открыты.') : d.steps ? t('Ворота открывает подпись. Её ставит {t}, нужны две победы.', { t: t(boss.name) }) : t('Дорогу сюда ещё строят, но посмотреть уже можно.');
    const flaps = [0, 1, 2, 3].map(i => `<path class="flap" style="--i:${i}" fill="${i % 2 ? c.cloth2 : c.cloth}" d="M${-92 + i * 46 + 1} 0h44v52q0 5-5 5h-34q-5 0-5-5z"/>`).join(''), foot = T.lands[d.id].foot?.() || D.bush(112, 3);
    const x = side ? g.x + g.s * (150 * z + 26 + w / 2) : Math.max(-f.W / 2 + w / 2 + 16, Math.min(f.W / 2 - w / 2 - 16, f.phone ? 0 : g.x - g.s * 60)), y = side ? g.y - 226 * z : q.low + 14;
    return el(`<div class="gate ${open ? 'open' : 'shut'}">
      <svg class="arch" style="left:calc(var(--cx) + ${Math.round(g.x - 170 * z)}px);top:${Math.round(g.y - 256 * z)}px" width="${340 * z}" height="${290 * z}" viewBox="-170 -70 340 290" aria-hidden="true">
        <defs><clipPath id="door-${d.id}"><rect x="-93" y="0" width="186" height="187"/></clipPath></defs>
        <ellipse cx="6" cy="187" rx="142" ry="13" fill="#16323A" opacity=".13"/>
        <g clip-path="url(#door-${d.id})"><rect x="-93" y="0" width="186" height="187" fill="${c.sky}"/><image href="${T.img(next.art)}" x="${-IMG * 8 / 9}" y="${187 - cut * IMG}" width="${IMG * 16 / 9}" height="${IMG}" preserveAspectRatio="none"/></g>
        <rect class="door" x="-93" y="57" width="186" height="130" fill="none"/>
        <g>${flaps}</g>
        <path d="M-113-14h20v202h-20zM93-14h20v202H93z" fill="#A9714E"/><path d="M-100-14h7v202h-7zM106-14h7v202h-7z" fill="#7E5240"/><path d="M-119 176h32v14h-32zM87 176h32v14H87z" fill="#8E8F86"/>
        <path d="M-126-12H126V2H-126z" fill="#8F694D"/><path d="M-150-38Q0-58 150-38l8 22Q0-34-158-16z" fill="#445E8E"/><path d="M-158-16Q0-34 158-16v8Q0-26-158-8z" fill="#2E426E"/><path d="M-26-50h52v9h-52z" fill="#2E426E"/>
        <g class="lamps"><g transform="translate(-136 58) scale(.86)">${D.lantern('var(--lamp)', 'var(--lamp2)')}</g><g transform="translate(136 58) scale(.86)">${D.lantern('var(--lamp)', 'var(--lamp2)')}</g></g>
        <g transform="translate(-140 194) scale(.8)">${foot}</g><g transform="translate(142 196) scale(.72)">${foot}</g>
      </svg>
      <div class="ticket" style="left:calc(var(--cx) + ${Math.round(x)}px);top:${Math.round(y)}px;width:${w}px"><p class="kick">${esc(t('Дальше по дороге'))}</p><h2>${esc(t(next.name))}</h2><div class="row">${open || !d.steps ? '' : T.face(d.people.at(-1))}<p>${esc(say)}</p></div><button class="${open ? 'go' : 'alt'} wide" data-to="${next.id}">${esc(open ? t('В путь') : t('Заглянуть вперёд'))}</button></div>
    </div>`);
  };

  // ---- переход ----
  let busy = false; const ease = u => u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2, page = $('#page');
  // То, что пролетает мимо: листья чайной, флажки рынка. Летит из проёма наружу, на обратном пути внутрь.
  const BIT = { market: c => `<path d="M-13-9H13L0 13Z" fill="${c}"/>`, leaf: c => `<path d="M-14 0Q-4-12 14 0 -4 12-14 0Z" fill="${c}"/><path d="M-12 0H8" stroke="#0003" stroke-width="1.6"/>` };
  function drift(x, y, to, back) {
    const c = T.themes.get(to.id).colors, box = el('<div class="drift" aria-hidden="true"></div>'), far = Math.hypot(innerWidth, innerHeight) * .62, tone = [c.cloth, c.accent, c['accent-2'] || c.cloth2, c.road2]; page.after(box);
    const all = Array.from({ length: innerWidth < 760 ? 9 : 16 }, (_, i) => { const a = i * 2.4 + .5, r = far * (.7 + (i * 37 % 10) / 22), b = el(`<svg width="34" height="34" viewBox="-17 -17 34 34" style="left:${x - 17}px;top:${y - 17}px">${(BIT[to.id] || BIT.leaf)(tone[i % 4])}</svg>`), at = (k, z, o) => ({ transform: `translate(${Math.cos(a) * r * k}px, ${Math.sin(a) * r * k * .8 + 40 * k * k}px) rotate(${i * 47 + k * 260}deg) scale(${z})`, opacity: o }), way = [at(.05, .15, 0), at(.16, .4, 1), at(.6, 1, 1), at(1, 1.7, 0)]; box.append(b); return b.animate(back ? way.reverse() : way, { duration: 1050, delay: 120 + (i * 53) % 330, easing: back ? 'cubic-bezier(.2,.7,.4,1)' : 'cubic-bezier(.6,0,.8,.5)', fill: 'both' }).finished; }); Promise.allSettled(all).then(() => box.remove());
  }
  // Полёт сквозь ворота страницы land. scape это рисунок другого района позади неё. back: из проёма наружу.
  async function fly(land, d, other, back, ghosts = []) {
    const door = $('.door', land).getBoundingClientRect(), box = land.getBoundingClientRect(), view = page.getBoundingClientRect(), f = T.frame(page), v = T.seat(other, f), z = door.width / 186;
    const hx = door.left + door.width / 2, hy = door.top + door.height / 2, S = 1.05 * Math.max((hx - view.left) / door.width * 2, (view.right - hx) / door.width * 2, (hy - view.top) / door.height * 2, (view.bottom - hy) / door.height * 2);
    const s0 = IMG * z / v.h, px = v.left + v.w / 2, py = v.low, sx = hx - view.left, sy = door.bottom - view.top, ox = (sx - s0 * px) / (1 - s0), oy = (sy - s0 * py) / (1 - s0);
    // Слой с рисунком другого района. По бокам его отражения, чтобы у рисунка не было краёв.
    const far = el(`<div class="beyond" style="${vars(other)}"><div class="far"><i style="top:${v.low - 4}px"></i></div></div>`), inner = far.firstElementChild; inner.prepend(T.vista(other, f, v)); { const art = $('.art', inner); for (const s of [-1, 1]) { const c = art.cloneNode(); c.alt = ''; c.style.left = v.left + s * (v.w - 1) + 'px'; c.style.transform = 'scaleX(-1)'; art.before(c); } } inner.style.transformOrigin = `${ox}px ${oy}px`;
    if (other.steps) { const q = T.lay(other, f, { x: v.x, w: v.wide, lean: v.lean }), way = T.way(q, f); inner.append(el(`<svg class="on" width="${f.P}" height="1200" viewBox="${-f.cx} 0 ${f.P} 1200" style="top:${v.low}px"><path d="${way}" fill="var(--road2)" transform="translate(0 7)"/><path d="${way}" fill="var(--road)"/></svg>`)); }
    ghosts.forEach(g => { inner.append(g); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'both' }).finished.then(() => g.remove()); }); page.before(far);
    const X = hx - box.left, Y = hy - box.top, a = door.width / 2, b = door.height / 2; land.style.cssText += `;${vars(d)};transform-origin:${X}px ${Y}px;clip-path:path(evenodd,"M-9000-9000H19000V29000H-9000ZM${X - a} ${Y - b}H${X + a}V${Y + b}H${X - a}Z");will-change:transform`;
    const frames = (from, to) => Array.from({ length: 31 }, (_, i) => { const u = ease(back ? 1 - i / 30 : i / 30); return { transform: `scale(${Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * u).toFixed(5)})` }; }), time = { duration: 1250, fill: 'both' };
    const title = $('.title', inner).animate(back ? [{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: .72 }, { opacity: 1 }], time), A = land.animate(frames(1, S), time), B = inner.animate(frames(s0, 1), time);
    drift(hx, hy, other, back);
    return { done: Promise.race([Promise.all([A.finished, B.finished, title.finished]), T.sleep(1900)]), end() { A.cancel(); land.style.clipPath = land.style.willChange = land.style.transformOrigin = ''; }, far };
  }
  T.travel = async (from, to) => {
    if (busy || !to) return; const go = arrived => { T.arrived = arrived; T.go('trail/' + to.id); }, k = T.districts.indexOf(to) - T.districts.indexOf(from); if (T.calm.matches || document.hidden || !k) return go(true);
    busy = true; page.inert = true; document.body.classList.add('flying'); let far = null; const land = $('.land', page), gate = $('.gate', page), door = $('.door', page)?.getBoundingClientRect(), seen = door && door.bottom > 40 && door.top < innerHeight - 40;
    try {
      if (k === 1 && seen) {
        if (gate.classList.contains('shut')) { gate.classList.add('lift'); await T.sleep(420); } const fl = await fly(land, from, to); far = fl.far; T.sleep(420).then(() => T.applyTheme(to.id)); await fl.done; go(true); page.inert = true; page.querySelectorAll('.path, .now, .places').forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })); await T.sleep(420);
      } else if (k === -1 && page.scrollTop < 260) {
        const top = page.scrollTop, old = $('.path', page).cloneNode(true); old.style.cssText += `;position:absolute;left:0;right:0;top:${$('.path', page).offsetTop}px`; go('gate'); page.inert = true; const next = $('.land', page), g = $('.gate', page); g.classList.add('lift'); const fl = await fly(next, to, from, true, [old]); far = fl.far; if (top) far.style.translate = `0 ${-top}px`; await fl.done; fl.end(); g.classList.remove('lift');
      } else { await land.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'both' }).finished; go(true); $('.land', page).animate([{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'ease-out' }); }
    } finally { far?.remove(); document.body.classList.remove('flying'); if ($('#stage').hidden) page.inert = false; busy = false; page.focus?.({ preventScroll: true }); }
  };
})();
