// Языки. Ключ перевода это сама русская строка: T.t('Сесть за доску').
// Подстановка: T.t('Коми {k}', { k: T.num(6.5) }). Число: T.t('{n} задача|{n} задачи|{n} задач', { n }).
// Словари: js/i18n/<язык>/<часть>.js, внутри Tropa.i18n.add('en', { 'Русская строка': 'Translation' }).
// Нет перевода: показываем русский и записываем строку в T.i18n.missing.
(() => {
  const T = window.Tropa, KEY = 'tropa.lang', LANGS = { ru: 'Русский', en: 'English', zh: '中文' }, PARTS = ['ui', 'content', 'world', 'manual'], dict = {}, loaded = {};
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, asked = new URLSearchParams(location.search).get('lang');
  const known = l => l === 'xx' || LANGS[l]; let lang = [asked, saved()].find(known) || 'ru'; // xx это проверочный язык: всё, что прошло через T.t, стоит в ⟦скобках⟧
  const form = (forms, n) => { const f = lang === 'en' ? +(n !== 1) : lang === 'zh' ? 0 : (d => (Number.isInteger(n) ? (n % 10 === 1 && n % 100 !== 11 ? 0 : d > 1 && d < 5 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2) : 1))(n % 10); return forms[Math.min(f, forms.length - 1)]; };
  const I = T.i18n = {
    langs: LANGS, missing: new Set(), get lang() { return lang; },
    add(l, d) { Object.assign(dict[l] ||= {}, d); },
    has: s => lang === 'ru' || !!dict[lang]?.[s],
    load(l) { if (l === 'ru' || l === 'xx') return Promise.resolve(); return loaded[l] ||= Promise.all(PARTS.map(p => new Promise(ok => { const s = document.createElement('script'); s.src = `js/i18n/${l}/${p}.js`; s.async = false; s.onload = s.onerror = ok; document.head.append(s); }))); },
  };
  T.t = (s, v) => {
    if (s == null || s === '') return ''; s = String(s); let x = lang === 'ru' ? s : dict[lang]?.[s]; if (x == null) { if (lang !== 'xx') I.missing.add(s); x = s; }
    if (v) { if ('n' in v && x.includes('|')) x = form(x.split('|'), Math.abs(+v.n)); x = x.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''); } return lang === 'xx' ? `⟦${x}⟧` : x;
  };
  T.num = x => String(Math.round(x * 10) / 10).replace('.', lang === 'ru' ? ',' : '.');
  T.date = (ts, o = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat({ ru: 'ru-RU', en: 'en-GB', zh: 'zh-CN' }[lang] || 'ru-RU', o).format(ts);
  const dress = () => { const r = document.documentElement; r.lang = lang === 'zh' ? 'zh-CN' : lang === 'xx' ? 'ru' : lang; document.title = T.t('Тропа го');
    if (lang === 'zh' && !document.getElementById('font-zh')) document.head.insertAdjacentHTML('beforeend', '<link id="font-zh" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@500;700;900&display=swap">'); };
  T.setLang = async l => { if (!known(l) || l === lang) return; await I.load(l); lang = l; try { localStorage.setItem(KEY, l); } catch { /* запомнить негде */ } dress(); T.emit('lang', l); };
  I.ready = I.load(lang).then(dress);
})();
