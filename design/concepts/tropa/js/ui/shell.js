// Оболочка: разделы, адреса и переходы.
// Новый раздел это T.ui.<имя> = { name, mount(page, args) } и строка в TABS. Адрес: #раздел/аргумент/аргумент.
// Адрес, который открывает стол, а не раздел (например #g/<партия>): T.links.g = ([id]) => { ... }.
(() => {
  const T = window.Tropa, { $, $$, esc, t } = T;
  const s = (d, x = '') => `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x}<path d="${d}"/></svg>`, dot = (x, y, r, f = 'currentColor') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${f === 'none' ? 'currentColor' : 'none'}"/>`;
  const TABS = [
    ['trail', s('M12 30C2 24 14 20 21 20S36 14 27 8', dot(13, 31, 4.5) + dot(21, 20, 4.5) + dot(28, 8, 4.5))],
    ['book', s('M20 11C15 7 9 7 4 9v21c5-2 11-2 16 2 5-4 11-4 16-2V9c-5-2-11-2-16 2zM20 11v21')],
    ['drills', s('M20 5v30M5 20h30', dot(20, 20, 7.5))],
    ['play', s('M20 9a11 11 0 110 22', dot(14, 20, 10) + dot(26, 20, 9, 'none'))],
    ['studio', s('M23 17L34 6M8 32c0-6 3-9 7-9s6 3 5 6c-1 4-6 5-12 3zM18 22l5 4')],
  ];
  const LOGO = '<svg viewBox="0 0 50 40" aria-hidden="true"><circle cx="17" cy="20" r="15" fill="#1D2136"/><ellipse cx="12" cy="13" rx="4.4" ry="2.6" fill="#6B7494" transform="rotate(-24 12 13)"/><circle cx="33" cy="20" r="13.600" fill="#FFFDF6" stroke="#CDBF9F" stroke-width="2.800"/><path d="M40 28a11 11 0 01-11 2" fill="none" stroke="#E0D6BF" stroke-width="3" stroke-linecap="round"/></svg>';
  const nav = $('#nav'), page = $('#page'); let leave = null; T.links = T.links || {};
  // Кнопки создаются один раз, дальше меняются только надписи и отметка открытого раздела, поэтому полотна не мигают.
  nav.innerHTML = `<button class="brand" data-tab="trail">${LOGO}<b></b></button><nav class="tabs">${TABS.map(([id, i]) => `<button data-tab="${id}">${i}<span></span></button>`).join('')}</nav><button class="plate" data-tab="me"></button>`;
  const text = (e, s) => { if (e.textContent !== s) e.textContent = s; }, mark = (b, on) => on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const draw = () => { const h = T.state.hero, me = $('.plate', nav), brand = $('.brand', nav); // T.user ставит js/core/api.js после входа
    text($('b', brand), t('Тропа го')); brand.setAttribute('aria-label', t('Тропа го')); $('.tabs', nav).setAttribute('aria-label', t('Разделы'));
    $$('.tabs button', nav).forEach(b => { text($('span', b), t(T.ui[b.dataset.tab].name)); mark(b, T.tab === b.dataset.tab); });
    const html = `${T.face(h.face)}<span>${esc(T.user?.name || t(h.name))}<small>${esc(t('около {k} кю', { k: T.kyu() }))}</small></span>`; if (me.was !== html) { me.innerHTML = html; me.was = html; } me.setAttribute('aria-label', t('Аккаунт')); mark(me, T.tab === 'me'); };
  T.langPicker = () => { const p = T.el(`<div class="langs" role="radiogroup" aria-label="${esc(t('Язык'))}">${Object.entries({ ru: 'RU', en: 'EN', zh: '中文' }).map(([l, n]) => `<button type="button" role="radio" aria-checked="${T.i18n.lang === l}" data-lang="${l}" title="${T.i18n.langs[l]}">${n}</button>`).join('')}</div>`); p.onclick = e => { const l = e.target.closest('button')?.dataset.lang; if (l) T.setLang(l); }; return p; };
  const same = (a, b) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
  T.setHash = (h, replace) => { try { if (!same(location.hash.slice(1), h)) history[replace ? 'replaceState' : 'pushState'](null, '', '#' + h); } catch { /* в чужой рамке адрес менять нельзя */ } };
  // where: 'book' или 'book/manual/ladder'. replace: не добавлять шаг в историю браузера.
  T.go = (where = 'trail', { replace } = {}) => {
    let [id, ...args] = String(where).split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); if (T.links[id]) { mount('play', []); T.setHash(where, replace); return T.links[id](args); } if (!T.ui[id]) { id = 'trail'; args = []; }
    mount(id, args); T.setHash([id, ...args.map(encodeURIComponent)].join('/'), replace);
  };
  function mount(id, args) {
    T.closeTable?.(); const st = $('#stage'); st.hidden = true; st.innerHTML = ''; st.className = ''; page.inert = nav.inert = false; T.closeStory = null; document.body.classList.remove('at-table'); leave?.(); leave = null; page.innerHTML = ''; page.onclick = page.onscroll = null; page.scrollTop = 0; document.body.classList.remove('on-art'); T.tab = id; T.args = args; page.dataset.tab = id;
    if (T.state.set.theme !== 'auto') T.applyTheme(T.state.set.theme); else if (id !== 'trail' || !T.theme) T.applyTheme(T.here().id);
    draw(); leave = T.ui[id].mount(page, args) || null;
  }
  nav.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) T.go(b.dataset.tab); };
  const follow = () => { const h = location.hash.slice(1); if (!same(h, [T.tab, ...(T.args || [])].map(encodeURIComponent).join('/'))) T.go(h || 'trail', { replace: true }); }; addEventListener('popstate', follow); addEventListener('hashchange', follow);
  addEventListener('keydown', () => document.body.classList.add('by-keys'), true); addEventListener('pointerdown', () => document.body.classList.remove('by-keys'), true); // рамка вокруг доски нужна только тем, кто играет с клавиатуры
  addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.tray:not([hidden])')) return $('.look').click(); if (T.closeStory) return T.closeStory(); const x = $('.leave'); if (x) x.click(); else $$('.pop').forEach(p => p.remove()); } });
  T.on('state', draw); T.on('user', draw); T.on('lang', () => { if (document.body.classList.contains('at-table')) draw(); else T.go([T.tab, ...(T.args || [])].map(encodeURIComponent).join('/'), { replace: true }); });
  T.i18n.ready.then(() => { T.go(location.hash.slice(1) || 'trail', { replace: true }); T.ogs.back().then(yes => { if (yes) T.go('play/live'); }); });
})();
