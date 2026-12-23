// Камни. B и W описывают материал, рисует js/core/matter.js. Тень и блик окна добавляются сами.
// base цвет, gloss блеск, rough размытость блика, shell линии раковины, grain зерно, glow просвет цвета glowColor, sss мягкий свет сквозь край.
// Можно вместо этого дать свою функцию draw(g, 'B'|'W', радиус, вариант), как у набора «Плоские».
(() => {
  const disc = (g, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  const add = s => Tropa.stones.add(s);
  add({ id: 'shell', name: 'Сланец и раковина', note: 'Матовый чёрный, белый с линиями', B: { base: '#24262D', gloss: .3, rough: .5, grain: .12 }, W: { base: '#FBF7EE', line: '#C4B08C', gloss: .75, rough: .1, shell: 1, sss: 1 } });
  add({ id: 'yunzi', name: 'Юньцзы', note: 'Чёрный на просвет зеленоватый', B: { base: '#1C2524', gloss: .5, rough: .2, glow: .3, glowColor: '#2F7A62' }, W: { base: '#F6F4E6', gloss: .45, rough: .3, glow: .35, glowColor: '#DDE6C8', sss: 1 } });
  add({ id: 'jade', name: 'Нефрит', note: 'Тёмная зелень и молоко', B: { base: '#1F6B55', gloss: .9, rough: .08, glow: .5, glowColor: '#58B592', sss: .5 }, W: { base: '#EFF8F1', gloss: .9, rough: .08, glow: .5, glowColor: '#BFE0CE', sss: 1 } });
  add({ id: 'candy', name: 'Слива и рис', note: 'Мягкие цветные камни', B: { base: '#7E3A73', gloss: .85, rough: .1, glow: .45, glowColor: '#C770A8', sss: .5 }, W: { base: '#FFF2DA', gloss: .85, rough: .1, glow: .4, glowColor: '#FFD9A0', sss: 1 } });
  add({ id: 'flat', name: 'Плоские', note: 'Без объёма, как рисунки на тропе', draw(g, c, r) {
    const [a, b, d] = c === 'B' ? ['#2A2F45', '#1B1F31', '#525A78'] : ['#FFFDF6', '#E4DDCE', '#FFFFFF']; disc(g, r, b);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.fillStyle = a; g.beginPath(); g.arc(-r * .12, -r * .16, r * .96, 0, 7); g.fill(); g.restore();
    g.fillStyle = d; g.beginPath(); g.ellipse(-r * .38, -r * .44, r * .26, r * .15, -.7, 0, 7); g.fill();
  } });
})();
