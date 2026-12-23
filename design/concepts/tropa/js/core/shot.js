// Снимок страницы для замечания. Страница рисует себя сама: копия видимого DOM → SVG foreignObject → холст → JPEG.
//   T.shot()          { url, w, h, ms, how, find(x, y) }   w и h в пикселях страницы, find описывает элемент под точкой
//   T.shot.warm()     заранее прочитать стили, шрифты и картинки, чтобы сам снимок был быстрым
//   T.shot.screen()   запасной путь: браузер спросит, какое окно снять
//   T.shot.hide(s)    убрать из строки имя и логин игрока
//   T.errors          последние 10 ошибок страницы. Собираем здесь, потому что этот файл грузится до экранов
// Не попадают: всё с атрибутом data-noshot, имя и логин, поля с паролем (закрашены), картинки, которые нельзя прочитать.
(() => {
  const T = window.Tropa, NS = 'http://www.w3.org/2000/svg';

  // ---- ошибки страницы ----
  T.errors = [];
  const oops = (msg, at = '') => { const l = T.errors, s = String(msg).slice(0, 400), last = l.at(-1); if (last?.msg === s && last.at === at) last.times = (last.times || 1) + 1; else { l.push({ time: new Date().toISOString(), msg: s, at }); if (l.length > 10) l.shift(); } };
  const where = e => (e?.stack || '').split('\n').filter(x => /:\d+:\d+/.test(x)).slice(0, 4).map(x => x.trim().replace(/https?:\/\/[^/]+\//g, '')).join(' < ');
  addEventListener('error', e => { const f = e.target; if (f && f !== window && (f.src || f.href)) oops('Не загрузился файл', String(f.src || f.href).slice(0, 200)); else oops(e.message, where(e.error) || `${e.filename || ''}:${e.lineno || 0}`); }, true);
  addEventListener('unhandledrejection', e => oops(e.reason?.message || e.reason, where(e.reason)));

  // ---- личное ----
  const names = () => [T.user?.name, T.user?.login, T.state?.hero.name].filter(x => x && x.length > 1 && x !== 'Вы').sort((a, b) => b.length - a.length);
  const hider = () => { const l = names().map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); if (!l.length) return s => s; const r = new RegExp(`(?<![\\p{L}\\p{N}])(?:${l.join('|')})(?![\\p{L}\\p{N}])`, 'giu'); return s => s.replace(r, m => '•'.repeat(Math.min(12, m.length))); };
  const secret = f => f.type === 'password' || /password|username|one-time/.test(f.getAttribute('autocomplete') || '') || /pass|login/i.test(f.name + ' ' + f.id);

  // ---- чтение файлов: каждый один раз ----
  const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f().catch(e => { memo.delete(k); throw e; })); return memo.get(k); };
  const load = url => fetch(url, { signal: AbortSignal.timeout(4000) }).then(r => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r; });
  const textOf = url => once('t' + url, async () => (await load(url)).text());
  const dataOf = url => once('d' + url, async () => { const b = await (await load(url)).blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(b); }); });
  const URLS = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']*))\s*\)/g;
  // Размеры окна и условия @media считаем по настоящей странице: у картинки своё окно, оно на полоску выше.
  const units = css => css.replace(/(?<![\w#])(-?\d*\.?\d+)[dsl]?v(h|w|min|max)\b/g, (_, n, k) => `calc(${n} * var(--shot-v${k}))`), media = css => css.replace(/@media([^{;]+)\{/g, (_, q) => `@media ${matchMedia(q.trim()).matches ? 'all' : 'not all'}{`);
  // Картинки из стилей лежат в переменных: одна и та же не повторяется в снимке двадцать раз.
  const album = () => { const l = new Map(); return {
    swap: (css, base) => css.replace(URLS, (all, a, b, c) => { const u = a ?? b ?? c; if (!u || /^(data:|#)/.test(u)) return all; let full; try { full = new URL(u, base).href; } catch { return 'none'; } if (!l.has(full)) l.set(full, `--shot-${l.size}`); return `var(${l.get(full)})`; }),
    css: async () => `html{${(await Promise.all([...l].map(async ([u, v]) => `${v}:${await dataOf(u).then(d => `url("${d}")`, () => 'none')}`))).join(';')}}`,
  }; };

  // ---- стили и шрифты ----
  async function sheets(soft) { // текст всех таблиц стилей страницы. Своя не прочиталась (открыли файлом): ошибка, и тогда снимаем по вычисленным стилям, а отсюда берём только шрифты
    const out = await Promise.all([...document.styleSheets].map(async s => {
      if (s.disabled || (s.media.mediaText && !matchMedia(s.media.mediaText).matches)) return null; const base = s.href || document.baseURI;
      if (!s.href) return { css: s.ownerNode?.textContent || [...s.cssRules].map(r => r.cssText).join('\n'), base };
      try { return { css: await textOf(s.href), base }; } catch (e) { try { return { css: [...s.cssRules].map(r => r.cssText).join('\n'), base }; } catch { if (soft || !/^file:/.test(s.href)) return null; throw e; } }
    })); return out.filter(Boolean);
  }
  const FACE = /@font-face\s*\{[^}]*\}/g, COMMENT = /\/\*[\s\S]*?\*\//g;
  // Берём только те части шрифта, буквы которых есть на странице. Один файл на все толщины встраиваем один раз.
  async function fonts(list, text) {
    const used = new Set(Array.from(text, c => c.codePointAt(0))), faces = new Map(), prop = (b, k) => b.match(new RegExp(`${k}\\s*:\\s*([^;}]+)`))?.[1].trim();
    for (const { css, base } of list) for (const b of css.match(FACE) || []) {
      const src = [...(prop(b, 'src') || '').matchAll(URLS)].map(m => m[1] ?? m[2] ?? m[3])[0], range = prop(b, 'unicode-range'); if (!src) continue;
      if (range && !range.split(',').some(r => { const [a, z] = r.trim().replace(/^U\+/i, '').split('-').map(x => parseInt(x, 16)); for (const c of used) if (c >= a && c <= (z ?? a)) return true; return false; })) continue;
      const url = new URL(src, base).href, fam = prop(b, 'font-family'), style = prop(b, 'font-style') || 'normal', w = (prop(b, 'font-weight') || '400').replace('normal', '400').replace('bold', '700').split(/\s+/).map(Number), k = [fam, style, url].join(), f = faces.get(k) || { fam, style, url, range, w: [1000, 1] };
      f.w = [Math.min(f.w[0], ...w), Math.max(f.w[1], ...w)]; faces.set(k, f);
    }
    const inside = (c, range) => !range || range.split(',').some(r => { const [a, z] = r.trim().replace(/^U\+/i, '').split('-').map(x => parseInt(x, 16)); return c >= a && c <= (z ?? a); }), out = { css: '', probe: [] };
    await Promise.all([...faces.values()].map(async f => { const d = await dataOf(f.url).catch(() => null); if (!d) return; out.css += `@font-face{font-family:${f.fam};font-style:${f.style};font-weight:${f.w[0]} ${f.w[1]};font-display:block;src:url("${d}");${f.range ? `unicode-range:${f.range}` : ''}}\n`;
      const c = [...used].find(c => inside(c, f.range) && /[\p{L}\p{N}]/u.test(String.fromCodePoint(c))); if (c) out.probe.push(`<i style="position:absolute;left:${out.probe.length * 20}px;top:0;font:${f.style} ${f.w[0]} 16px/20px ${f.fam.replace(/"/g, "'")};color:#000">${String.fromCodePoint(c)}</i>`); }));
    return out;
  }

  // ---- копия видимой части страницы ----
  const SKIP = new Set(['script', 'noscript', 'template', 'link', 'meta', 'title', 'head', 'style', 'iframe', 'object', 'embed']), px = x => Math.round(x * 100) / 100 + 'px';
  const kebab = p => p.startsWith('--') ? p : p.replace(/[A-Z]/g, c => '-' + c.toLowerCase()).replace(/^(webkit|moz)-/, '-$1-').replace('css-', '');
  function copy(W, H, pics, how) {
    const doc = document.implementation.createHTMLDocument(''), hide = hider(), wait = [], rules = [], seen = [], text = [], moving = new Map(); let id = 0;
    for (const a of document.getAnimations?.() || []) { const e = a.effect, el = e?.target; if (!el || e.pseudoElement) continue; const set = moving.get(el) || new Set(); for (const k of e.getKeyframes()) for (const p in k) if (!/^(offset|computedOffset|easing|composite)$/.test(p)) set.add(kebab(p)); moving.set(el, set); }

    const paint = (n, c) => { // холст: доска, камни, падающий снег
      let u = ''; try { const r = n.getBoundingClientRect(), k = Math.min(1, Math.max(r.width, 1) * how.scale / n.width); if (n.width && n.height && r.width) { if (k < .9) { const s = document.createElement('canvas'); s.width = Math.round(n.width * k); s.height = Math.round(n.height * k); s.getContext('2d').drawImage(n, 0, 0, s.width, s.height); u = s.toDataURL(); } else u = n.toDataURL(); } } catch { /* холст с чужой картинкой прочитать нельзя */ }
      if (u) c.style.background = `url("${u}") 0 0 / 100% 100% no-repeat`;
    };
    const fill = (n, c, tag) => { // то, что человек ввёл в поля
      if (tag === 'textarea') { c.textContent = secret(n) ? '' : hide(n.value); return; } if (tag === 'select') { [...c.querySelectorAll('option')].forEach((o, i) => o.toggleAttribute('selected', n.options[i]?.selected)); return; }
      if (n.type === 'checkbox' || n.type === 'radio') return void c.toggleAttribute('checked', n.checked); if (n.type === 'file') return;
      if (secret(n) && n.value) { c.setAttribute('value', ''); c.removeAttribute('placeholder'); c.style.background = 'currentColor'; } else c.setAttribute('value', hide(n.value));
    };
    // Прокрутка: у копии её нет, поэтому сдвигаем содержимое. Обычному блоку хватает пустой строки сверху с отрицательным отступом.
    const scrolled = (n, c) => {
      const x = n.scrollLeft, y = n.scrollTop; if (!x && !y) return null; const cs = getComputedStyle(n); if (/visible/.test(cs.overflowY + cs.overflowX)) return null;
      if (!x && /^(block|flow-root|list-item)$/.test(cs.display) && getComputedStyle(n, '::before').content === 'none') { c.dataset.shot = ++id; rules.push(`[data-shot="${id}"]{scrollbar-color:transparent transparent!important}[data-shot="${id}"]::before{content:"";display:block;margin-top:${px(-y)}}`); return null; }
      return { x, y, top: n.getBoundingClientRect().top + n.clientTop, pad: parseFloat(cs.paddingTop) || 0 };
    };
    const shift = (n, c, s) => { const cs = getComputedStyle(n); let y = -s.y; if (cs.position === 'sticky') { const r = n.getBoundingClientRect().top - s.top, p = n.previousElementSibling, own = p ? p.getBoundingClientRect().bottom - s.top + s.y : s.pad + (parseFloat(cs.marginTop) || 0); if (r > own - s.y + 1) y = r - own; } c.style.translate = `${px(-s.x)} ${px(y)}`; };

    const walk = (n, inSvg, sc) => {
      if (n.nodeType === 3) { const s = hide(n.data); text.push(s); return doc.createTextNode(s.replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, '')); }
      const tag = n.localName; if (n.nodeType !== 1 || SKIP.has(tag) || n.hasAttribute('data-noshot')) return null;
      const c = doc.importNode(n, false), st = n.getAttribute('style'); if (st) c.setAttribute('style', units(pics.swap(st, document.baseURI)));
      if (!inSvg) {
        const r = n.getBoundingClientRect(), far = r.bottom < -300 || r.top > H + 300 || r.right < -300 || r.left > W + 300;
        if (!n.getClientRects().length && getComputedStyle(n).display !== 'contents') { c.style.display = 'none'; return c; } // спрятано
        if (far) { const d = getComputedStyle(n).display; if (d !== 'inline' && d !== 'contents') { c.style.cssText += `;box-sizing:border-box;width:${px(r.width)};height:${px(r.height)};min-height:0;visibility:hidden`; if (sc) shift(n, c, sc); return c; } } // далеко за краем: оставляем только место
        if (r.width && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && !n.closest('[inert]')) seen.push([n, r]); if (sc) shift(n, c, sc);
      }
      if (!inSvg && n.childElementCount) { const cs = getComputedStyle(n); if (/auto|scroll/.test(cs.overflowY + cs.overflowX) && n.offsetWidth - n.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) < 1) c.style.cssText += ';scrollbar-width:none;scrollbar-gutter:auto'; } // на телефоне полоса прокрутки места не занимает
      if (how.computed) dress(n, c); const mv = moving.get(n); if (mv) { const cs = getComputedStyle(n); mv.forEach(p => c.style.setProperty(p, cs.getPropertyValue(p))); }
      if (tag === 'canvas') { paint(n, c); return c; } if (tag === 'video') return c; if (tag === 'select') { for (const o of n.childNodes) c.append(doc.importNode(o, true)); fill(n, c, tag); text.push(n.textContent); return c; }
      if (tag === 'img') { ['srcset', 'sizes', 'loading', 'alt'].forEach(a => c.removeAttribute(a)); c.removeAttribute('src'); const u = n.currentSrc || n.src; if (u) wait.push(dataOf(u).then(d => c.setAttribute('src', d), () => { c.style.cssText += `;width:${px(n.offsetWidth)};height:${px(n.offsetHeight)};visibility:hidden`; })); return c; }
      if (inSvg && tag === 'image') { const u = n.href.baseVal; c.removeAttribute('href'); if (u) wait.push(dataOf(new URL(u, document.baseURI).href).then(d => c.setAttribute('href', d), () => { })); }
      const svg = inSvg ? tag !== 'foreignObject' : tag === 'svg', in2 = svg ? null : scrolled(n, c); if (tag !== 'textarea') for (const k of n.childNodes) { const x = walk(k, svg, in2 && k.nodeType === 1 ? in2 : null); if (x) c.append(x); }
      if (tag === 'input' || tag === 'textarea') { if (n.placeholder) text.push(n.placeholder); fill(n, c, tag); text.push(n.value || ''); } return c;
    };

    // Запасной вид стилей: всё вычисленное прямо на элемент. Нужен, когда страницу открыли файлом и таблицы стилей прочитать нельзя.
    let plain = null, frame = null; const DROP = /^(transition|animation|-webkit-locale|(min-|max-)?(inline|block)-size|(margin|padding|inset|border|scroll|overflow|contain-intrinsic|overscroll).*-(inline|block)|border-(start|end)|inset-(inline|block)|cursor|pointer-events|user-select)/;
    const base = tag => { if (!plain) { plain = new Map(); frame = document.body.appendChild(document.createElement('iframe')); frame.dataset.noshot = ''; frame.style.cssText = 'position:fixed;left:-999px;width:10px;height:10px;border:0'; } if (!plain.has(tag)) { const d = frame.contentDocument, e = d.body.appendChild(d.createElement(tag)), cs = frame.contentWindow.getComputedStyle(e), m = {}; for (const p of cs) m[p] = cs.getPropertyValue(p); plain.set(tag, m); e.remove(); } return plain.get(tag); };
    const diff = (cs, b) => { let s = ''; for (const p of cs) { if (DROP.test(p)) continue; const v = cs.getPropertyValue(p); if (v !== b[p] || p === 'color' || p.startsWith('font')) s += `${p}:${v};`; } return pics.swap(s, document.baseURI); };
    const dress = (n, c) => {
      const cs = getComputedStyle(n), keep = c.style.background; c.setAttribute('style', diff(cs, base(n.namespaceURI === NS ? 'span' : n.localName))); if (keep) c.style.background = keep;
      if (n.namespaceURI !== NS) for (const w of ['::before', '::after']) { const q = getComputedStyle(n, w); if (q.content === 'none' || q.content === 'normal') continue; c.dataset.shot ||= ++id; rules.push(`[data-shot="${c.dataset.shot}"]${w}{${diff(q, base('span'))}content:${q.content}}`); text.push(q.content); }
    };

    const html = doc.importNode(document.documentElement, false), body = walk(document.body, false); frame?.remove(); html.setAttribute('style', pics.swap(html.getAttribute('style') || '', document.baseURI)); html.style.width = px(W); html.style.height = px(H); html.append(body); if (how.computed) html.removeAttribute('class');
    return { html, doc, rules, seen, text: text.join(''), wait };
  }

  // ---- снимок ----
  const scaleOf = (W, H) => Math.min(Math.max(1, Math.min(2, devicePixelRatio || 1)), Math.max(1920 / Math.max(W, H), .5)); // не больше 1920 по длинной стороне
  async function draw(computed) {
    const t0 = performance.now(), W = document.documentElement.clientWidth, H = innerHeight, scale = scaleOf(W, H), pics = album(), c = copy(W, H, pics, { computed, scale }), list = await sheets(computed).catch(e => { if (computed) return []; throw e; });
    const own = computed ? '' : list.map(s => units(media(pics.swap(s.css.replace(COMMENT, '').replace(FACE, '').replace(/@import[^;]+;/g, ''), s.base))).replace(/:root\b/g, 'html')).join('\n'), quoted = [...own.matchAll(/content\s*:\s*(["'])(.*?)\1/g)].map(m => m[2]).join('');
    const [face, imgs] = await Promise.all([fonts(list, c.text + quoted), pics.css(), ...c.wait]), style = c.doc.createElement('style'), P = 20;
    style.textContent = `${face.css}:where(a[href]){text-decoration:underline}\n${own}\n${imgs}\nhtml{--shot-vw:${W / 100}px;--shot-vh:${H / 100}px;--shot-vmin:${Math.min(W, H) / 100}px;--shot-vmax:${Math.max(W, H) / 100}px}\n${c.rules.join('\n')}\n*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}`; c.html.prepend(style);
    const xml = `<svg xmlns="${NS}" width="${W}" height="${H + P}" viewBox="0 0 ${W} ${H + P}"><foreignObject x="0" y="0" width="${W}" height="${H}">${new XMLSerializer().serializeToString(c.html)}</foreignObject><foreignObject x="0" y="${H}" width="${W}" height="${P}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;height:${P}px;background:#fff">${face.probe.join('')}</div></foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); await img.decode();
    // Картинка готова раньше, чем шрифты внутри неё, и текст пропадает. Под снимком стоит полоска с буквой каждого шрифта: ждём, пока видны все.
    const n = face.probe.length; if (n) { const p = document.createElement('canvas'), g = p.getContext('2d', { willReadFrequently: true }); p.width = n * P; p.height = P; for (let i = 0; i < 60; i++) { g.fillStyle = '#fff'; g.fillRect(0, 0, p.width, P); g.drawImage(img, 0, H, n * P, P, 0, 0, n * P, P); if (face.probe.every((_, k) => g.getImageData(k * P, 0, P, P).data.some((v, j) => j % 4 === 0 && v < 140))) break; await T.sleep(20); } }
    const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const g = cv.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, W, H, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/jpeg', .86), w: W, h: H, ms: Math.round(performance.now() - t0), how: computed ? 'computed' : 'sheets', find: finder(c.seen) };
  }
  // Что под точкой: самый маленький видимый элемент. Разработчику это скажет больше, чем кружок на картинке.
  const finder = seen => (x, y) => { let best = null, area = Infinity; for (const [n, r] of seen) { const a = r.width * r.height; if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && a <= area) { best = n; area = a; } } if (!best) return '';
    const path = []; for (let n = best; n && n !== document.body && path.length < 5; n = n.parentElement) path.unshift(n.localName + (n.id ? '#' + n.id : '') + [...n.classList].slice(0, 3).map(k => '.' + k).join('')); const s = hider()((best.innerText || best.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')).slice(0, 80); return path.join(' > ') + (s ? ` «${s}»` : ''); };

  T.shot = async () => { try { return await draw(false); } catch (e) { console.warn('Снимок по таблицам стилей не вышел, пробуем по вычисленным стилям:', e?.message || e); return draw(true); } };
  T.shot.hide = s => hider()(String(s));
  T.shot.warm = async () => { try { const l = await sheets(), u = new Set(); await fonts(l, document.body.innerText + '0123456789№•'); document.querySelectorAll('[style*="url("]').forEach(e => { const r = e.getBoundingClientRect(); if (r.bottom > -300 && r.top < innerHeight + 300) for (const m of e.getAttribute('style').matchAll(URLS)) { const x = m[1] ?? m[2] ?? m[3]; if (x && !x.startsWith('data:')) u.add(new URL(x, document.baseURI).href); } }); await Promise.allSettled([...u].map(dataOf)); } catch { /* не успели заранее, прочитаем при снимке */ } };
  T.shot.canScreen = () => !!navigator.mediaDevices?.getDisplayMedia;
  T.shot.screen = async () => {
    const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false, preferCurrentTab: true }), ours = [...document.querySelectorAll('[data-noshot]')]; ours.forEach(e => { e.style.visibility = 'hidden'; });
    try { const v = document.createElement('video'); v.srcObject = s; v.muted = true; await v.play(); await T.sleep(350); const k = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight)), cv = document.createElement('canvas'); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); return { url: cv.toDataURL('image/jpeg', .86), w: cv.width, h: cv.height, ms: 0, how: 'screen', find: () => '' }; }
    finally { s.getTracks().forEach(t => t.stop()); ours.forEach(e => { e.style.visibility = ''; }); }
  };
})();
