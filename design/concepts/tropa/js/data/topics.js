// Темы: общий ключ для навыков, веток тропы, задач и учебника. Описание: docs/learning/15-skills.md
// lessons: уроки, которые уже есть на тропе; later: районы, где тема откроется; pos: номера C.drills; page: главная страница учебника.
(() => {
  const T = window.Tropa;
  T.topicGroups = [
    { id: 'catch', t: 'Захват' }, { id: 'shape', t: 'Форма' }, { id: 'life', t: 'Жизнь и смерть' }, { id: 'fight', t: 'Бой' }, { id: 'board', t: 'Вся доска' }, { id: 'end', t: 'Конец партии' },
  ];
  T.topics = [
    { id: 'atari', g: 'catch', t: 'Атари', lessons: ['0.01', '0.02', '0.09', '0.10'], drills: ['0.02', '0.09', '0.10'], pos: [], page: 'atari', game: true },
    { id: 'edge', g: 'catch', t: 'Прижать к краю', lessons: ['0.12'], drills: ['0.12'], pos: [], page: 'side' },
    { id: 'ladder', g: 'catch', t: 'Лестница', lessons: ['1.01', '1.02', '1.23'], drills: ['1.01', '1.23'], pos: [], page: 'ladder' },
    { id: 'net', g: 'catch', t: 'Сеть', lessons: ['1.03', '1.06'], drills: ['1.03', '1.06'], pos: [], page: 'net' },
    { id: 'snap', g: 'catch', t: 'Обратный захват', lessons: ['1.04', '1.05'], drills: ['1.04', '1.05'], pos: [], page: 'snap', game: true },
    { id: 'link', g: 'shape', t: 'Соединить и разрезать', lessons: ['0.11', '1.08'], drills: ['0.11'], pos: [], page: 'link', game: true },
    { id: 'forms', g: 'shape', t: 'Хорошие формы', lessons: ['1.09', '1.10', '1.11'], drills: [], pos: [], page: 'good' },
    { id: 'reflex', g: 'shape', t: 'Рефлексы ближнего боя', lessons: ['1.12'], drills: [], pos: [], page: 'head' },
    { id: 'eyes', g: 'life', t: 'Два глаза', lessons: ['0.13', '1.13', '1.14'], drills: ['0.13', '1.13', '1.14'], pos: [], page: 'eyes', game: true },
    { id: 'nakade', g: 'life', t: 'Фигуры глаз', lessons: ['1.15', '1.16'], drills: ['1.16'], pos: [], page: 'four' },
    { id: 'kill', g: 'life', t: 'Убить или выжить', lessons: ['1.07', '1.17', '1.18'], drills: ['1.17', '1.18'], pos: [], page: 'status' },
    { id: 'corner', g: 'life', t: 'Группы в углу', lessons: [], later: ['temple', 'port'], drills: [], pos: [], page: 'ell' },
    { id: 'contact', g: 'fight', t: 'Касание', lessons: ['1.19', '1.20'], drills: [], pos: [1], page: 'contact' },
    { id: 'split', g: 'fight', t: 'Слабые группы', lessons: ['1.21', '1.22', '1.24'], drills: [], pos: [2, 3, 4], page: 'strong' },
    { id: 'ko', g: 'fight', t: 'Ко', lessons: ['0.03', '0.04'], drills: [], pos: [], page: 'ko' },
    { id: 'race', g: 'fight', t: 'Гонка дыханий', lessons: [], later: ['temple'], drills: [], pos: [], page: 'race' },
    { id: 'open9', g: 'board', t: 'Начало на 9×9', lessons: ['0.15', '0.18'], drills: [], pos: [0, 5, 6], page: 'nine' },
    { id: 'think', g: 'board', t: 'Выбор хода', lessons: ['0.19', '1.25', '1.26'], drills: [], pos: [], page: 'r-before' },
    { id: 'invade', g: 'board', t: 'Вторжение', lessons: [], later: ['temple'], drills: [], pos: [7, 8, 9], page: 'invade' },
    { id: 'big', g: 'board', t: 'Большая доска', lessons: [], later: ['port'], drills: [], pos: [], page: 'where' },
    { id: 'border', g: 'end', t: 'Граница', lessons: ['0.16'], drills: [], pos: [], page: 'border' },
    { id: 'score', g: 'end', t: 'Счёт', lessons: ['0.05', '0.07', '0.08'], drills: [], pos: [], page: 'score' },
    { id: 'finish', g: 'end', t: 'Вовремя закончить', lessons: ['0.06', '0.17'], drills: ['0.17'], pos: [], page: 'repair', game: true },
  ];
  T.topic = id => T.topics.find(t => t.id === id);
  T.topicOf = lesson => T.topics.find(t => t.lessons.includes(lesson));
  T.topicOfPos = i => T.topics.find(t => t.pos.includes(i));
})();
