// Доски. face лицо, side торец, line линии, shade цвет тени под камнями.
// wood описывает рисунок дерева (js/core/matter.js). Без wood получается гладкий лак.
(() => {
  const add = b => Tropa.boards.add(b);
  add({ id: 'kaya', name: 'Кая', note: 'Тёплое дерево, прямые линии', face: '#F0C982', side: '#D9A45C', line: '#3B2110', shade: '66,30,4', wood: { dark: '#B8752E', rings: 7.5, late: .5, fiber: .34, tone: .42, shine: .9 } });
  add({ id: 'hinoki', name: 'Светлый кипарис', note: 'Почти без рисунка, мягкий свет', face: '#F8E3BB', side: '#E6C58E', line: '#553A20', shade: '84,48,14', wood: { dark: '#DDB273', rings: 4.6, late: .5, fiber: .3, tone: .4, shine: 1 } });
  add({ id: 'katsura', name: 'Багряник', note: 'Рыжая доска с языками рисунка', face: '#D99A5E', side: '#B97A42', line: '#32190A', shade: '52,18,2', wood: { dark: '#A4602C', rings: 2.6, late: .55, fiber: .5, tone: .55, shine: .8, cut: 'flat' } });
  add({ id: 'walnut', name: 'Орех', note: 'Тёмная доска, светлые линии', face: '#86573C', side: '#6B4230', line: '#F2DDBE', shade: '18,6,2', wood: { dark: '#4A2A1B', rings: 2.4, late: .7, fiber: .7, tone: .7, shine: .9, cut: 'flat' } });
  add({ id: 'mint', name: 'Мятный лак', note: 'Гладкая крашеная доска', face: '#A9DCC6', side: '#7CC0A4', line: '#1C5747', shade: '8,60,46' });
  add({ id: 'indigo', name: 'Синий лак', note: 'Для вечерних партий', face: '#3A57A8', side: '#2A4186', line: '#DCE6FF', shade: '6,10,44' });
  add({ id: 'paper', name: 'Белый лист', note: 'Как диаграмма в книге', face: '#FBFBFD', side: '#DADDE8', line: '#2B3350', shade: '40,46,84' });
})();
