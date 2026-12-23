// Цвета приложения. Шесть районов = один день: утро, полдень, после дождя, закат, снег в сумерках, ночь.
// ground земля, road дорога, sky небо, cloth вкладки, accent главное действие, paper листы и панели.
(() => {
  const add = (id, name, when, dark, colors) => Tropa.themes.add({ id, name, when, dark, colors });
  add('tea', 'Чайная', 'Утро', false, {
    sky: '#FCE3CF', ground: '#CFE2B7', ground2: '#BBD7A2', road: '#FBF3DC', road2: '#E9DDB9', cloth: '#2F4B9B', cloth2: '#243B7D', 'cloth-ink': '#FFFFFF',
    accent: '#CF4319', 'accent-2': '#AB3410', 'accent-ink': '#FFFFFF', ink: '#1F2A4D', soft: '#445266', paper: '#FFFFFF', paper2: '#EEF6E6', line: '#D3E2C6',
  });
  add('market', 'Рынок', 'Полдень', false, {
    sky: '#BDE6F2', ground: '#DFA58A', ground2: '#D4957A', road: '#FBEEDD', road2: '#E3C3AA', cloth: '#16787A', cloth2: '#0E5F61', 'cloth-ink': '#FFFFFF',
    accent: '#C22F4F', 'accent-2': '#981F3A', 'accent-ink': '#FFFFFF', ink: '#3F1726', soft: '#5B3128', paper: '#FFFFFF', paper2: '#FBEFE6', line: '#EED6C6',
  });
  add('temple', 'Храм', 'После дождя', false, {
    sky: '#D9EFE6', ground: '#8FCBA6', ground2: '#7DBE97', road: '#E3F1DC', road2: '#C5DDBE', cloth: '#17594A', cloth2: '#0F4438', 'cloth-ink': '#FFFFFF',
    accent: '#F6B23C', 'accent-2': '#CF8A14', 'accent-ink': '#2B2205', ink: '#12382F', soft: '#254A3E', paper: '#FFFFFF', paper2: '#E6F4EA', line: '#C2DFCD',
  });
  add('port', 'Порт', 'Закат', false, {
    sky: '#FFD3B0', ground: '#9BD0E4', ground2: '#84C3DB', road: '#F3EBDD', road2: '#DCCFB8', cloth: '#124B74', cloth2: '#0C3858', 'cloth-ink': '#FFFFFF',
    accent: '#FF6F4E', 'accent-2': '#D24A2B', 'accent-ink': '#3A0F04', ink: '#0F3350', soft: '#294C66', paper: '#FFFFFF', paper2: '#E7F4F9', line: '#C3DFEA',
  });
  add('school', 'Школа', 'Снег, сумерки', false, {
    sky: '#F5B8C4', ground: '#CFCBEF', ground2: '#BFBAE7', road: '#FAF8FF', road2: '#E0DBF5', cloth: '#4A3D94', cloth2: '#382D78', 'cloth-ink': '#FFFFFF',
    accent: '#F08A4B', 'accent-2': '#C4632A', 'accent-ink': '#341403', ink: '#2B2358', soft: '#48417A', paper: '#FFFFFF', paper2: '#F1EFFB', line: '#D8D4F0',
  });
  add('salon', 'Салон', 'Ночь', true, {
    sky: '#1B1440', ground: '#33235A', ground2: '#3D2B69', road: '#6B54A3', road2: '#55418A', cloth: '#E58FA6', cloth2: '#C96F88', 'cloth-ink': '#2A1137',
    accent: '#FFC65C', 'accent-2': '#D69A2C', 'accent-ink': '#33210A', ink: '#F8EFFF', soft: '#C9B8E4', paper: '#443174', paper2: '#3A2866', line: '#5D4892',
  });
})();
