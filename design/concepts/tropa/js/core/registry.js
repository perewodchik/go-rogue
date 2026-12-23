// Каркас кастомизации. Всё, что можно заменить, лежит в четырёх реестрах:
//   themes  цвета приложения      (набор CSS-переменных)
//   boards  материал доски        (цвета и функция рисунка)
//   stones  камни                 (функция, которая рисует один камень)
//   scenes  целое окно с доской   (что угодно: картинка, холст, WebGL)
// Новая вещь это один файл, который вызывает Tropa.<реестр>.add({...}), и одна строка в index.html.
window.Tropa = (() => {
  const registry = kind => {
    const map = new Map();
    return {
      add(item) {
        if (!item.id || !item.name) throw new Error(`${kind}: нужны id и name`);
        map.set(item.id, item); return item;
      },
      get: id => map.get(id) || map.values().next().value,
      has: id => map.has(id),
      all: () => [...map.values()],
    };
  };

  const T = {
    themes: registry('themes'), boards: registry('boards'), stones: registry('stones'), scenes: registry('scenes'),
    ui: {}, // экраны регистрируют себя сами
    calm: matchMedia('(prefers-reduced-motion: reduce)'),
  };

  // Картинка по имени. Файл выбирает js/data/art.js: рисунок из Antigravity или временный рисунок кодом.
  // Адрес полный: относительный внутри CSS-переменной браузер считал бы от папки css.
  T.img = name => T.art?.[name] ? new URL(T.art[name], document.baseURI).href : '';

  // ---- события ----
  const subs = {};
  T.on = (ev, f) => { (subs[ev] ||= new Set()).add(f); return () => subs[ev].delete(f); };
  T.emit = (ev, x) => subs[ev]?.forEach(f => f(x));

  // ---- темы ----
  T.applyTheme = (id, el = document.documentElement) => {
    const t = T.themes.get(id);
    for (const [k, v] of Object.entries(t.colors)) el.style.setProperty('--' + k, v);
    el.style.colorScheme = t.dark ? 'dark' : 'light';
    if (el === document.documentElement) { el.dataset.tone = t.dark ? 'dark' : 'light'; T.theme = t; T.emit('theme', t); }
    return t;
  };

  // ---- мелочи для экранов ----
  T.$ = (s, el = document) => el.querySelector(s);
  T.$$ = (s, el = document) => [...el.querySelectorAll(s)];
  T.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  T.el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  T.sleep = ms => new Promise(r => setTimeout(r, ms));
  T.plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  return T;
})();
