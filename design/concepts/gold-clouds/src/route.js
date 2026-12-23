// Дорога игрока. Чтобы продлить её, добавьте строку: место, уроки или соперника.
export const FOES = { mika: { name: 'Мика', who: 'Девочка, 9 лет, ждёт маму' }, goro: { name: 'Горо', who: 'Хозяин чайной' }, toma: { name: 'Тома', who: 'Гонец, всегда спешит' }, fumi: { name: 'Фуми', who: 'Хозяйка лавки тканей' }, nao: { name: 'Нао', who: 'Ваш сверстник и соперник' } };
export const ROUTE = [ // глава 1, играется целиком
  { place: 'station', lessons: ['0.01', '0.02', '0.03'] },
  { place: 'station', duel: 'mika', actor: 'mika', key: 'mika-first', first: true, title: 'Мика: кто первым снимет камень' },
  { place: 'station', lessons: ['0.04', '0.05', '0.06', '0.07', '0.08'] },
  { place: 'well', lessons: ['0.09', '0.10', '0.11', '0.12', '0.13', '0.14'] },
  { place: 'well', duel: 'mika', actor: 'mika', key: 'mika', komi: .5, title: 'Мика: целая партия' },
  { place: 'mill', lessons: ['0.15', '0.16', '0.17', '0.18'] },
  { place: 'bridge', duel: 'nao', actor: 'nao1', key: 'nao1', drill: 0, komi: .5, title: 'Нао: доиграть позицию' },
  { place: 'veranda', lessons: ['0.19', '0.20'] },
  { place: 'tea', duel: 'goro', actor: 'goro', key: 'goro', boss: true, komi: .5, title: 'Горо, хозяин чайной' },
];
// Глава 2 в прототипе не играется: по ней видно, как из таких же строк собирается следующая.
export const NEXT = [
  { place: 'fish', lessons: ['1.01', '1.02', '1.03', '1.04', '1.05', '1.06', '1.07'] },
  { place: 'carpenter', lessons: ['1.08', '1.09', '1.10', '1.11', '1.12'] },
  { place: 'square', duel: 'toma', actor: 'toma', key: 'toma', drill: 1, komi: 6.5, title: 'Тома: доиграть позицию' },
  { place: 'daruma', lessons: ['1.13', '1.14', '1.15', '1.16', '1.17', '1.18'] },
  { place: 'sumo', lessons: ['1.19', '1.20', '1.21', '1.22', '1.23'] },
  { place: 'lane', duel: 'nao', actor: 'nao2', key: 'nao2', drill: 2, komi: 6.5, title: 'Нао: две слабые группы' },
  { place: 'bath', lessons: ['1.24', '1.25', '1.26'] },
  { place: 'cloth', duel: 'fumi', actor: 'fumi', key: 'fumi', boss: true, komi: 6.5, title: 'Фуми, хозяйка лавки' },
];
export const STEPS = ROUTE.flatMap(r => r.duel ? [{ ...r, id: r.key }] : r.lessons.map(id => ({ place: r.place, lesson: id, id })));
