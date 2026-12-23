// Мир тропы: люди, районы, сцены сюжета и порядок шагов. Чтобы продлить тропу, допишите строку в steps.
(() => {
  const T = window.Tropa;
  // kyu целевое, не измеренное: в игре его заменит калибровка.
  T.people = {
    goro:    { name: 'Горо',    who: 'Хозяин чайной',             play: 'Спокойно соединяется и не рискует', kyu: 24, color: '#F6B65A', img: 'goro', boss: true },
    mika:    { name: 'Мика',    who: 'Девять лет, ждёт маму',      play: 'Ставит атари при любой возможности', kyu: 28, color: '#F58FA8', img: 'mika' },
    toma:    { name: 'Тома',    who: 'Курьер, всегда спешит',      play: 'Режет везде и оставляет слабости', kyu: 21, color: '#FFD25E', img: 'toma' },
    fumi:    { name: 'Фуми',    who: 'Хозяйка лавки тканей',       play: 'Лестницы и сети', kyu: 18, color: '#8ED1C2', img: 'fumi', boss: true },
    ryoko:   { name: 'Рёко',    who: 'Реставратор, ещё учится',    play: 'Строит глаза заранее', kyu: 16, color: '#F4C95D', img: 'ryoko' },
    enso:    { name: 'Энсё',    who: 'Монах',                      play: 'Ищет смерть групп и терпит до конца', kyu: 14, color: '#7FBF9B', img: 'enso', boss: true },
    zheng:   { name: 'Чжэн',    who: 'Моряк из Шанхая',            play: 'Начинает драки в центре', kyu: 12, color: '#6DB7DB', img: 'zheng' },
    soyun:   { name: 'Со Юн',   who: 'Механик, бывшая инсей',      play: 'Мастер ко-борьбы', kyu: 10, color: '#A9DCE3', img: 'soyun', boss: true },
    kei:     { name: 'Кэй',     who: 'Ученик горной школы',        play: 'Рано занимает углы, жаден до территории', kyu: 8, color: '#F7B8A0', img: 'kei' },
    aoi:     { name: 'Аои',     who: 'Наставница школы',           play: 'Отдаёт территорию за влияние', kyu: 6, color: '#8C80D6', img: 'aoi', boss: true },
    viktor:  { name: 'Виктор',  who: 'Переводчик',                 play: 'Ровно, с сильным эндшпилем', kyu: 4, color: '#E9A9B8', img: 'viktor' },
    shizuka: { name: 'Сидзука', who: 'Хозяйка салона',             play: 'Наказывает лишние ходы', kyu: 2, color: '#C9A6E8', img: 'shizuka', boss: true },
    nao:     { name: 'Нао',     who: 'Ваш сверстник и соперник',   play: 'Всегда чуть сильнее вас', kyu: 0, color: '#7CC8E8', img: 'nao' },
  };
  T.faces = { 'hero-a': '#FFE08A', 'hero-b': '#BFE3D0', 'hero-c': '#BBD7F2', 'hero-d': '#FFC9A8' };
  T.byName = Object.fromEntries(Object.entries(T.people).map(([id, p]) => [p.name, id]));

  const L = (...ids) => ids.map(id => ({ id, lesson: id }));
  const range = (s, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${s}.${String(a + i).padStart(2, '0')}`);

  // Ветка растёт из шага at и добавляет только то, чему этот шаг научил: задачи, позицию, страницу учебника или записки соперника.
  // Правила: не больше трёх остановок; открывается, когда шаг пройден; пройти можно в любой день; дорога никогда не ждёт ветку.
  // Сторону выбирает дорога: на шаге с веткой она поворачивает, а ветка уходит внутрь поворота, где свободно. Поэтому ставьте ветки не чаще, чем через шаг.
  // Остановки: { drill: урок }, { pos: номер C.drills }, { page: страница учебника }, { notes: соперник }.
  T.districts = [
    { id: 'tea', name: 'Чайная у станции', stage: 0, chapter: 0, people: ['mika', 'goro'], teacher: 'goro', scene: 'tea', art: 'place-tea',
      steps: [{ id: 'st-arrive', story: true, t: 'Последняя станция' }, ...L(...range(0, 1, 3)), { id: 'mika-first', duel: 'mika', first: true, t: 'Кто первым снимет камень' }, ...L(...range(0, 4, 11)),
        { id: 'mika', duel: 'mika', komi: .5, t: 'Целая партия' }, ...L('0.12', '0.13', '0.14'), { id: 'st-nao', story: true, t: 'Пять подписей' }, ...L('0.15', '0.16', '0.17'),
        { id: 'nao1', duel: 'nao', komi: .5, t: 'Первая встреча' }, ...L('0.18', '0.19', '0.20'), { id: 'goro', duel: 'goro', boss: true, komi: .5, t: 'Подпись Горо' }],
      branches: [
        { at: '0.02', look: 'bowls', t: 'Поснимать камни', nodes: [{ drill: '0.02' }, { page: 'breath' }] },
        { at: 'mika-first', look: 'trip', t: 'Записки Мики', nodes: [{ notes: 'mika' }] },
        { at: '0.08', look: 'count', t: 'Проверить счёт', nodes: [{ page: 'score' }] },
        { at: '0.11', look: 'tea', t: 'Отработать три приёма', nodes: [{ drill: '0.09' }, { drill: '0.10' }, { drill: '0.11' }] },
        { at: '0.13', look: 'eyes', t: 'Край и глаза', nodes: [{ drill: '0.12' }, { drill: '0.13' }, { page: 'eyes' }] },
        { at: '0.15', look: 'sit', t: 'Начать самому', nodes: [{ pos: 0 }, { page: 'nine' }] },
        { at: '0.17', look: 'hole', t: 'Найти дыру', nodes: [{ drill: '0.17' }, { page: 'repair' }] },
        { at: '0.19', look: 'rest', t: 'Перед боссом', nodes: [{ page: 'r-before' }] },
      ] },
    { id: 'market', name: 'Старый рынок', stage: 1, chapter: 1, people: ['toma', 'fumi'], teacher: 'fumi', scene: 'market', art: 'place-market',
      steps: [{ id: 'st-market', story: true, t: 'Семь минут' }, ...L(...range(1, 1, 5)), { id: 'toma', duel: 'toma', komi: 6.5, t: 'Партия на бегу' }, ...L(...range(1, 6, 12)),
        { id: 'nao2', duel: 'nao', komi: 6.5, t: 'Вторая встреча' }, ...L(...range(1, 13, 18)), { id: 'st-fumi', story: true, t: 'Нитка наискосок' }, ...L(...range(1, 19, 26)),
        { id: 'fumi', duel: 'fumi', boss: true, komi: 6.5, t: 'Подпись Фуми' }],
      branches: [
        { at: '1.02', look: 'ladder', t: 'Побегать по лестнице', nodes: [{ drill: '1.01' }, { page: 'ladder' }] },
        { at: '1.04', look: 'net', t: 'Поймать хитрее', nodes: [{ drill: '1.03' }, { drill: '1.04' }, { page: 'snap' }] },
        { at: 'toma', look: 'bike', t: 'Записки Томы', nodes: [{ notes: 'toma' }] },
        { at: '1.07', look: 'post', t: 'Выбрать приём', nodes: [{ drill: '1.05' }, { drill: '1.06' }] },
        { at: '1.11', look: 'pots', t: 'Формы рядом', nodes: [{ page: 'good' }, { page: 'bad' }] },
        { at: '1.14', look: 'masks', t: 'Глаз или нет', nodes: [{ drill: '1.13' }, { drill: '1.14' }] },
        { at: '1.16', look: 'tiles', t: 'Фигуры глаз', nodes: [{ drill: '1.16' }, { page: 'four' }] },
        { at: '1.18', look: 'scales', t: 'Жить или убить', nodes: [{ drill: '1.17' }, { drill: '1.18' }, { page: 'r-groups' }] },
        { at: '1.20', look: 'board', t: 'Доиграть касание', nodes: [{ pos: 1 }, { page: 'contact' }] },
        { at: '1.22', look: 'tent', t: 'Доиграть бой', nodes: [{ pos: 2 }, { pos: 3 }, { pos: 4 }] },
        { at: '1.25', look: 'spools', t: 'Перед боссом', nodes: [{ page: 'r-capture' }] },
      ] },
    { id: 'temple', name: 'Бамбуковый храм', stage: 2, chapter: 2, people: ['ryoko', 'enso'], teacher: 'ryoko', scene: 'temple', art: 'place-temple' },
    { id: 'port', name: 'Порт', stage: 3, chapter: 3, people: ['zheng', 'soyun'], teacher: 'soyun', scene: 'port', art: 'place-port' },
    { id: 'school', name: 'Горная школа', stage: 4, chapter: 4, people: ['kei', 'aoi'], teacher: 'aoi', scene: 'school', art: 'place-school' },
    { id: 'salon', name: 'Столичный салон', stage: 5, chapter: 5, people: ['viktor', 'shizuka'], teacher: 'viktor', scene: 'salon', art: 'place-salon' },
  ];
  T.district = id => T.districts.find(d => d.id === id);

  // Сюжет. who: кто говорит. ask: ответы игрока, у каждого своя реплика дальше. Любую сцену можно пропустить.
  T.stories = {
    'st-arrive': { place: 'tea', lines: [
      { who: 'goro', t: 'Поезд дальше не идёт. Следующий утром.' },
      { who: 'goro', t: 'Зато вода закипела. Садись.' },
      { ask: [['Что это за доска?', 'Это го. Правила объясню, пока чай заваривается. А играть сам учусь шестьдесят лет.'], ['Мне бы только переждать.', 'Все так говорят. А потом садятся за го. Мика вон тоже «только маму ждёт». Второй год.'],
        ['Я уже играю в го.', 'Тогда не буду мучить тебя азами. Крепко играешь?', { who: 'goro', ask: [['Правила знаю, но путаюсь.', 'Значит, начнём с территории. Остальное вспомнишь по дороге.', 'rules'], ['Увереннее новичка, около 20 кю.', 'Проверим сразу. Обыграешь меня дважды, и подпись твоя.', 'tea'], ['Крепко, 15 кю или сильнее.', 'Верю. Подпись ставлю авансом, а на рынке спросишь Фуми. С ней не заскучаешь.', 'market']] }]], who: 'goro' },
      { who: 'mika', t: 'Дедушка Горо мне один раз проиграл!' },
      { who: 'goro', t: 'Один раз.' },
      { who: 'goro', t: 'Возьми чёрный камень. Он ходит первым.' },
    ] },
    'st-nao': { place: 'tea', lines: [
      { who: 'nao', t: 'О. За моей доской кто-то сидит.' },
      { who: 'goro', t: 'Доска моя. И чай мой.' },
      { who: 'nao', t: 'Я Нао. Иду в столицу. В салоне Сидзуки раз в году за первую доску пускают любого.' },
      { ask: [['Прямо любого?', 'Любого, у кого есть пять подписей. Их ставят хозяева досок по дороге, если у них выиграть.'], ['Почему пешком?', 'По дороге пять хороших досок. Обыграл хозяина, получил подпись. С пятью пускают.']], who: 'nao' },
      { who: 'nao', t: 'Первая у Горо. Пойдём вместе? Кто дойдёт последним, тот угощает.' },
    ] },
    'st-market': { place: 'market', lines: [
      { who: 'toma', t: 'Осторожно! Ой. Это была твоя нога?' },
      { who: 'toma', t: 'Стой, это подпись Горо? Значит, ты в столицу. Я туда письма вожу.' },
      { ask: [['Подвезёшь?', 'На багажнике письма. Но обыграешь меня, и покажу короткую дорогу.'], ['Сыграем?', 'Сейчас? У меня семь минут. Хватит!']], who: 'toma' },
      { who: 'toma', t: 'Только учти: я режу всё, что плохо держится.' },
    ] },
    'st-fumi': { place: 'market', lines: [
      { who: 'fumi', t: 'Вы третий день ходите мимо лавки и смотрите не на ткани, а на доску.' },
      { ask: [['Мне нужна ваша подпись.', 'Подпись не покупают. Её шьют, стежок за стежком.'], ['Красивый узор.', 'Это не узор, это лестница. Видите, как нитка идёт наискосок до самого края?']], who: 'fumi' },
      { who: 'fumi', t: 'Закончите с уроками и садитесь. Две победы, и я распишусь.' },
    ] },
  };

  // ---- состояние тропы ----
  const C = window.TropaContent;
  T.lesson = id => C.lessons.find(l => l.id === id);
  T.route = T.districts.flatMap(d => (d.steps || []).map(s => ({ ...s, d })));
  T.step = id => T.route.find(s => s.id === id);
  T.isDone = id => !!T.state.done[id];
  T.current = () => T.route.find(s => !T.isDone(s.id));
  T.status = id => T.isDone(id) ? 'done' : T.current()?.id === id ? 'now' : 'lock';
  T.title = s => s.lesson ? T.lesson(s.lesson).t : s.t;
  T.here = () => (T.current() || T.route.at(-1)).d;
  T.finish = id => { T.state.done[id] = 1; T.save(); };
  T.districtDone = d => { const l = (d.steps || []).filter(s => s.lesson); return [l.filter(s => T.isDone(s.id)).length, l.length || C.program.filter(p => p.n === d.stage || (d.id === 'salon' && p.n === 6)).flatMap(p => p.sections).reduce((a, s) => a + s.l.length, 0)]; };
  // Сила: пока партий мало, это оценка по пройденной программе.
  T.kyu = () => { const n = T.route.filter(s => s.lesson && T.isDone(s.id)).length; return Math.max(18, 30 - Math.round(n * 12 / 46)); };
  // Кто уже играет, начинает не с первого шага: открываем тропу до его уровня.
  T.skipTo = lvl => { const to = { rules: '0.05', tea: 'goro', market: 'fumi' }[lvl]; for (const s of T.route) { if (s.id === to) break; T.state.done[s.id] = 1; } T.state.skip = lvl; T.save(); };
  T.nextNote = who => C.book.find(b => b.who === who && b.parts && b.stage <= Math.max(...T.route.filter(s => T.isDone(s.id)).map(s => s.d.chapter), 0) && !T.state.notes.includes(b.t));
})();
