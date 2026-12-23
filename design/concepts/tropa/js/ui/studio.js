// Мастерская: сцена, доска, камни, цвета. Живой стол остаётся на месте, рядом листается всё, что можно заменить.
(() => {
  const T = window.Tropa, { $, el, esc, t } = T;
  const SAMPLE = { n: 9, b: ['cc', 'gc', 'dd', 'ed', 'cf', 'ff', 'gg', 'de', 'hf'], w: ['fc', 'fd', 'ee', 'fe', 'cg', 'dg', 'eg', 'gd', 'cd'], v: [] };
  T.ui.studio = { name: 'Мастерская', mount(page) {
    const box = el('<div class="studio"><div class="show"></div><div class="racks"></div></div>'); page.append(box); const desk = new T.Table($('.show', box)).mount(T.here().scene); desk.lay(SAMPLE);
    let c = 'B'; const loop = async () => { for (;;) { const p = await desk.ask(c); if (!p || !desk.s) return; if (!desk.st.has(p) && await desk.put(p, c) >= 0) c = c === 'B' ? 'W' : 'B'; } }; loop();
    const racks = $('.racks', box); for (const [k, h, n] of [['scenes', t('Сцена'), t('Всё окно с доской. Меняется и посреди партии.')], ['boards', t('Доска')], ['stones', t('Камни')], ['themes', t('Цвета приложения'), t('На тропе цвет всегда задаёт район.')]]) { const s = el(`<section><h2>${esc(h)}</h2>${n ? `<p class="soft">${esc(n)}</p>` : ''}</section>`); s.append(T.picker(k, h)); if (k === 'scenes') s.append(el(`<p class="slot"><b>${esc(t('Место для вашей сцены'))}</b><span>${esc(t('Например, трёхмерный пруд с рыбками. Один файл в папке scenes, образец лежит рядом.'))}</span></p>`)); racks.append(s); }
    const more = el(`<section><h2>${esc(t('Удобство'))}</h2></section>`); more.append(T.switches('coords', 'light', 'sound')); racks.append(more);
    return () => { const s = desk; desk.s && s.destroy(); desk.s = null; };
  } };
})();
