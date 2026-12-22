const phone = '9:16', wide = '16:9', tablet = '3:4'
const nav = 'Bottom navigation, 64 px high, four items with a simple icon above each label: "Путь", "Учёба", "Партия", "Герой".'
const rail = 'Left navigation rail, 88 px wide, four items with a simple icon above each label: "Путь", "Учёба", "Партия", "Герой".'

// Внешность попадает в промпт, если имя есть в описании экрана. Лист добавляется в референсы.
export const cast = [
  { match: /\bhero\b/i, sheet: 'R1', text: 'The hero: about 16, short messy dark hair, olive work jacket over a grey hooded top, canvas shoulder bag.' },
  { match: /\bToma\b/, sheet: 'R2', text: 'Toma: a lean 19-year-old courier, bleached fringe, windbreaker, cycling gloves.' },
  { match: /\bFumi\b/, sheet: 'R2', text: 'Fumi: a 55-year-old fabric-shop owner, straight posture, reading glasses on a cord, measuring tape around the neck, plain dark dress.' },
  { match: /\bGoro\b/, sheet: 'R2', text: 'Goro: a broad 70-year-old tea-house owner, grey stubble, faded indigo apron, towel over the shoulder.' },
]

export const sheets = [
  {
    id: 'R1', title: 'Герой и Нао', ratio: wide, refs: [],
    body: `Character reference sheet on a plain flat background, no text.
Left half: the hero, about 16, short messy dark hair, thoughtful look, olive work jacket over a grey hooded top, canvas shoulder bag. Right half: Nao, the rival, also about 16, chin-length hair tucked behind one ear, navy school cardigan, sleeves pushed up, impatient half-smile.
For each character: one full-body front view, one three-quarter view and two head close-ups, calm and concentrating. Identical clothing and proportions in every view.`,
  },
  {
    id: 'R2', title: 'Соперники первых районов', ratio: wide, refs: [],
    body: `Character line-up on a plain flat background, no text. Four people standing side by side at correct relative height, with a head close-up above each.
1. Mika, a 9-year-old girl, two uneven pigtails, yellow raincoat, one shoelace undone.
2. Goro, a 70-year-old tea-house owner, broad and slow, grey stubble, faded indigo apron, towel over the shoulder.
3. Toma, a 19-year-old courier, lean, bleached fringe, windbreaker, cycling gloves, already leaning forward to leave.
4. Fumi, a 55-year-old fabric-shop owner, straight posture, reading glasses on a cord, measuring tape around the neck, plain dark dress.
Four clearly different silhouettes, ages and faces.`,
  },
]

export const screens = [
  {
    id: '01', title: 'Заставка', ratio: phone, refs: [],
    body: `Title screen. Full-bleed scene: a small tea house beside a provincial railway station, seen from across a wet street in the evening. Through its lit window two people bend over a go board. The hero stands outside with a shoulder bag, back to us, small in the frame. The upper third is quiet sky for the title "GO ROGUE", set large.
At the bottom, one full-width main button "Продолжить" and below it a plain text button "Новая игра".`,
  },
  {
    id: '02', title: 'Создание героя', ratio: phone, refs: [],
    body: `Character creation. The upper half shows the hero from the waist up in front of a plain wall. Below, a single-line name field containing "Рэн". Then a row of four round portrait thumbnails, the first selected with a thick ring, the last cut off by the screen edge to show that the row scrolls. Then a row of five plain colour swatches for the jacket.
Then a group headed "Опыт в го" with three stacked options, the second selected: "Не играл", "Знаю правила", "Пройти тест". Full-width main button at the bottom: "В путь".`,
  },
  {
    id: '03', title: 'Путь, телефон', ratio: phone, refs: [],
    body: `The journey map, which is the home screen. One continuous illustrated street of an old covered market, seen from a high three-quarter angle, winding from the bottom to the top of the screen. Seven stops sit on real places along the street: a stall, a stairway, a workshop. They are joined by a line of round go stones set into the pavement: black stones for the travelled part, pale stones ahead. The hero stands at the fifth stop. The last stop, at the top, is a fabric shop with a lit doorway where Fumi waits.
Top left: the district name "Старый рынок". Only the current stop has a label: a compact panel beside the hero with "Лестница" and the main button "Начать".
${nav} The first item is active.`,
  },
  {
    id: '04', title: 'Путь, десктоп', ratio: wide, refs: [],
    body: `The journey map on a desktop, which is the home screen. A wide panorama of an old covered market street running from left to right, seven stops on real places joined by a line of round go stones set into the pavement: black for the travelled part, pale ahead. The hero stands at the fifth stop, slightly right of centre. At the far right is a fabric shop with a lit doorway where Fumi waits. The neighbouring district, a bamboo hill with a temple roof, is just visible in the distance.
Top left of the map: "Старый рынок". Beside the hero, a compact panel with "Лестница" and the main button "Начать".
${rail} The first item is active.`,
  },
  {
    id: '05', title: 'Диалог', ratio: phone, refs: [],
    body: `Story dialogue. Full-bleed scene inside a covered market: Toma sits astride a delivery bicycle with one foot on the ground, twisting back toward us, with a folding go board strapped to the rear rack. The hero is partly visible from behind at the lower left.
The bottom quarter is one dialogue panel: speaker name "Тома", then the line "Пять минут до доставки. Успею тебя обыграть.", then two equally weighted reply buttons, one above the other: "Садись" and "В другой раз". A small text button at the top right: "Пропустить".`,
  },
  {
    id: '06', title: 'Соперник', ratio: phone, refs: [],
    body: `Opponent screen before a game. The upper 55 percent is a characterful portrait of Toma at a market stall, cap in hand, looking straight at us. Below on a plain surface: the large name "Тома" with the rank "21 кю" on the same baseline at the right, then one sentence "Режет везде, где можно. О своих слабостях забывает.".
Then two simple setting rows with the label on the left and the value on the right: "Доска" with "9×9", and "Ваши камни" with one black go stone. Full-width main button: "Играть". Back arrow at the top left.`,
  },
  {
    id: '07', title: 'Вступление босса', ratio: phone, refs: [],
    body: `Boss introduction. A tall, still composition: Fumi sits behind a go board in her fabric shop, seen from the player's seat at a slightly low angle. Tall shelves of folded cloth rise into shadow behind her. One lamp lights the board and her hands, and she holds a single white stone. The scene feels serious and calm.
In the lower third: the name "Фуми" in very large type, below it "18 кю", then "До двух побед, без подсказок". Full-width main button: "Начать серию". Back arrow at the top left.`,
  },
  {
    id: '08', title: 'Партия 9×9, телефон', ratio: phone, refs: ['board-9x9-match'],
    body: `The game screen, the most important screen of the app. The attached board fills the full width with 8 px side margins and sits slightly below the vertical centre. Nothing overlaps it.
Above the board, one row for the opponent: a 56 px portrait of Toma, "Тома", "21 кю", and at the far right a small black captured stone with "1". A short speech bubble from the portrait: "Угол мой!".
Directly below the board, one row for the player: a black stone with a bright ring to show it is the player's turn, and at the far right a small white captured stone with "0".
At the bottom, three evenly spaced controls with icon and label: "Подсказка", "Назад", "Пас". A menu icon at the top right. The remaining space is a calm, dim continuation of the market background.`,
  },
  {
    id: '09', title: 'Партия, десктоп', ratio: wide, refs: ['board-9x9-match'],
    body: `The game screen on a desktop. The attached board is a large square slightly left of centre and takes almost the full height, with 48 px margins above and below. Behind it is a quiet, darkened market interior with no detail near the board.
Right side panel, 320 px wide, full height. At the top: a large portrait of Toma, "Тома", "21 кю", a small black captured stone with "1". Under the portrait, his remark "Угол мой!". The middle of the panel is empty. At the bottom: a black stone with a bright ring showing the player's turn and a small white captured stone with "0", then a row of three controls with icon and label: "Подсказка", "Назад", "Пас". A menu icon at the panel's top right.`,
  },
  {
    id: '10', title: 'Партия, планшет', ratio: tablet, refs: ['board-9x9-match'],
    body: `The game screen on a portrait tablet. The attached board is a centred square about 88 percent of the screen width. Above it is a wide scene strip: Toma sits across the table from us, elbows on the edge, so that the board reads as lying between him and the player. At the left of the strip: "Тома" and "21 кю". At its right: a small black captured stone with "1".
Below the board, one row: at the left a black stone with a bright ring showing the player's turn and a small white captured stone with "0", at the right three controls with icon and label: "Подсказка", "Назад", "Пас". A menu icon at the top right.`,
  },
  {
    id: '11', title: 'Подсчёт', ratio: phone, refs: ['board-9x9-final'],
    body: `Scoring after both players passed. The attached final position fills the full width with 8 px side margins. Its small black and white squares mark each side's territory: keep every square.
Above the board: "Границы верны?". Below the board, two large numbers side by side, each next to a stone of its colour, black "46" and white "41,5". At the bottom, the full-width main button "Согласиться" and a text button "Отметить мёртвые камни".`,
  },
  {
    id: '12', title: 'Итог', ratio: phone, refs: [],
    body: `Result after a win. The upper half is a scene from the side: Toma leans back from the table with both hands on his head, laughing in disbelief, while the hero gathers stones into a bowl. A go board with a finished game lies on the table between them, seen at a shallow angle.
Below on a plain surface: the large headline "Победа на 4,5 очка". Then one row with an illustration of a folding fan, "Веер", and on the second line "Оценить счёт, 3 раза". Main button "Разобрать партию" and below it a text button "На карту".`,
  },
  {
    id: '13', title: 'Разбор', ratio: phone, refs: ['board-9x9-match'],
    body: `Game review as a second chance at a key moment. At the top: a back arrow and "Момент 2 из 3". Below it the attached board, full width with 8 px side margins.
Under the board, the question "Что сыграть чёрным?" and a text button "Показать ответ". Lower, a simple line chart of the score lead across the whole game: one thin line around a horizontal zero axis, three round markers on it, the second one larger. The axis ends are labelled "1" and "53". At the bottom, two buttons of equal width: "Раньше" and "Дальше".`,
  },
  {
    id: '14', title: 'Урок', ratio: phone, refs: ['board-lesson-liberties'],
    body: `Interactive lesson. At the top: a close icon and a thin progress bar divided into five segments, the first two filled. The attached board fills the width with 8 px side margins: one black stone in the centre and the four marked points around it.
Below the board: the heading "Дыхания" and the text "У этого камня их четыре. Закройте все, и он будет захвачен.". Goro's small portrait sits to the left of the text. Nothing else on the screen: the player continues by tapping the board.`,
  },
  {
    id: '15', title: 'Задача', ratio: phone, refs: ['board-puzzle-corner'],
    body: `Go problem. At the top: a close icon at the left and "3 из 8" at the right. The attached corner position fills the full width edge to edge. The right and bottom borders of the board are real, while the lines run off the image at the top and left.
Above the board, one line: "Ход чёрных". Below the board, in small muted text, the source: "Go Game Guru, лёгкие, № 1". At the bottom, two controls with icon and label: "Подсказка" and "Сначала". Large calm empty areas. This screen is used dozens of times a day, so it is the plainest in the app.`,
  },
  {
    id: '16', title: 'Учёба', ratio: phone, refs: [],
    body: `Study section. The first block is the largest: "12 задач на повторение" with the main button "Повторить".
Below it, the heading "Сборники" and a vertical list of three books, each shown as a physical book cover at the left with the title and progress at the right: "Go Game Guru, лёгкие" with "48 из 140", "Гокё Сюмё" with "0 из 520", and "Сюаньсюань цицзин" with a small lock icon and "Награда в Порту". Then two plain rows with arrows: "Уроки" and "Книга".
${nav} The second item is active.`,
  },
  {
    id: '17', title: 'Сумка', ratio: phone, refs: [],
    body: `Inventory shown as the hero's open canvas bag, its contents laid out on a wooden table and seen from above. Six real objects with generous space between them: a small iron teapot, an hourglass, a folding fan, an old thread-bound book, a wooden bowl of white stones, a folded indigo cloth. Each is drawn as a distinct object without a frame. The teapot is selected: it is slightly lifted with a clear outline.
Back arrow at the top left. The lower panel describes the selected object: "Чай", "Показывает один хороший ход", "Осталось 2", and the button "Взять в партию".`,
  },
  {
    id: '18', title: 'Герой', ratio: phone, refs: [],
    body: `Hero profile. The upper 45 percent: the hero sits on the tea-house steps with a go board on their knees. Over the calm part of the scene: "Рэн" and the large rank "19 кю".
Below: a thin line chart of the rank over time, rising in uneven steps, with axis labels "28 кю" at the start and "сейчас" at the end. Then six rows, each with a skill name and a thin plain bar of different length: "Захват", "Жизнь и смерть", "Форма", "Углы", "Стратегия", "Эндшпиль". Then two rows with arrows: "Сумка" and "Настройки".
${nav} The fourth item is active.`,
  },
  {
    id: '19', title: 'Новая партия и онлайн', ratio: phone, refs: [],
    body: `Choosing a game. At the top, a two-part switch: "Соперники" and "Онлайн", with the second part active.
Then a block for the first server: "OGS", the account name "ren_19k", a three-option size selector "9×9", "13×13", "19×19" with the last option selected, a row "Время на партию" with the value "20 минут", and the full-width main button "Найти соперника".
Below, clearly secondary, one plain row for the second server: "Fox" and at the right the muted text "Импорт SGF" with an arrow. Behind the top area there is a quiet scene of an internet-café window at night.
${nav} The third item is active.`,
  },
  {
    id: '20', title: 'Онлайн-партия 19×19', ratio: phone, refs: ['board-19x19-match'],
    body: `Online game on a full 19 by 19 board on a phone. The attached board fills the full width with 8 px side margins. The player is White and is placing a stone: a half-transparent white stone sits on an empty point in the open lower left area of the board. Above the board's upper left, a round magnifier 140 px wide shows that point and its neighbours at triple size, with the same half-transparent stone in its centre.
Above the board, one row: a plain round avatar, "kuro_ishi", "3 кю", and the clock "12:40" at the right. Below the board, one row: a white stone with a bright ring showing the player's turn and the clock "09:15" at the right.
At the bottom: a wide main button "Поставить" and next to it a square button with a cross icon. A menu icon at the top right.`,
  },
  {
    id: '21', title: 'Настройки', ratio: phone, refs: [],
    body: `Settings. Back arrow and the title "Настройки". A plain list on a flat surface with no illustration, 56 px rows and groups separated only by space.
Group one, rows with switches: "Подтверждать ход" on, "Координаты" off, "Звук камней" on, "Музыка" on.
Group two, rows with a value at the right: "Тема" with "Тёмная", "Язык" with "Русский".
Group three, rows with an arrow: "Движок для разбора" with the value "49 МБ", "Сохранить прогресс в файл", "Источники и лицензии".`,
  },
  {
    id: '22', title: 'Дерево дебюта', ratio: phone, refs: ['board-joseki-33'],
    body: `Opening explorer. At the top: a back arrow and "Вторжение 3-3". The attached corner fills the full width edge to edge. The right and bottom borders of the board are real, while the lines run off the image at the top and left. On the point marked A draw a solid ring instead of the letter, and on the point marked B draw a plain cross instead of the letter: the ring is the main move, the cross is a mistake.
Below the board, one thin horizontal path of small stones shows the moves so far: black, white, black, then an open fork with two short branches ending in a ring and a cross. Under it, one line of text: "Чёрные закрыли сторону. Что белым?". At the bottom, two controls with icon and label: "Назад" and "По памяти".`,
  },
  {
    id: '23', title: 'Позиционная задача', ratio: phone, refs: ['board-19x19-choice'],
    body: `Whole-board question with several possible answers, before the player has answered. At the top: a close icon at the left and "2 из 5" at the right. Above the board, one line: "Ход чёрных. Какой план сильнее?".
The attached board fills the full width with 8 px side margins. Its four letters A, B, C and D mark the candidate moves: keep them on their points. Nothing hints which one is best.
Below the board, four large equal buttons in one row carry the same four letters, none selected. Under them, a text button "Показать счёт". The rest of the screen is plain.`,
  },
  {
    id: '24', title: 'Программа', ratio: phone, refs: [],
    body: `Study programme as a list to read, not a tree of glowing nodes. Back arrow and the title "Жизнь группы", under it "18–14 кю".
Five plain rows for topics, each with a name at the left and four small round go stones at the right that show mastery, filled from left to right: "Каталог фигур" with three filled, "Приёмы" with two filled, "Гонка дыханий" with one filled, "Начало на 9×9" with none, "Большая доска" with none. The second row is open and shows three lessons beneath it: "Ханэ, которое убивает" with a check mark, "Вброс и ложный глаз" as the current one with the main button "Учить", and "Нехватка дыханий" in a normal, unlocked style.
At the bottom, one row "Экзамен" with an arrow.`,
  },
  {
    id: '25', title: 'Книга', ratio: phone, refs: [],
    body: `A collected book, open flat on a wooden table and seen from directly above, filling the screen below a slim top row with a back arrow and the title "Книга". The left leaf is the contents of one chapter: the heading "Старый рынок" and four page titles in a plain list, "Партия покрасневших ушей", "Цветок из четырёх камней", "Черепаший панцирь", "Пословицы".
The pages are visibly different sheets sewn into one binding: different paper tones, one with a torn edge, one folded in four. On the right leaf there is an empty place where a sheet is missing: only the stitching holes and a pencil note "У Фуми ещё 2". A cloth bookmark lies along the spine. No counters, no progress bar, no locks.`,
  },
  {
    id: '26', title: 'Страница книги', ratio: phone, refs: ['board-19x19-match'],
    body: `One page of the collected book, made for reading. A single sheet of paper fills the screen. At the top: a close icon at the left. The heading "Партия покрасневших ушей", below it one short paragraph in comfortable 17 px type: "Ученики не сомневались в победе учителя. Врач, который смотрел рядом, думал иначе.".
The attached board fills the sheet width with 8 px side margins, and the last stone keeps its small ring. Directly under the board, two plain arrow icons step the game back and forward. Below them, one more line of text: "Чему помогает этот камень?". The lower part of the sheet stays empty paper.`,
  },
  {
    id: '27', title: 'Записка соперника', ratio: phone, refs: [],
    body: `The moment after a game. Fumi, seen from the player's seat across the go board in her fabric shop, reaches over the finished board and holds out a folded sheet of old paper towards the viewer. Her hand and the sheet are the closest and sharpest things in the picture. The stones on the board are out of focus.
On the outside of the sheet, in handwriting: "Цветок из четырёх камней". In the lower quarter, on a plain dark area: the line "Вы сегодня отдали мне такой узел. Посмотрите, что он держит.", then the main button "Прочитать" and a text button "Потом". No reward icons, no counters.`,
  },
]
