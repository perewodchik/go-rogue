# go-rogue

Приключение, в котором учишься играть в го: путь по городу, задачи из настоящих сборников, соперники с измеренной силой. Сайт и PWA для телефона, планшета и десктопа.

Есть рабочий прототип: [«Тропа»](design/concepts/tropa/README.md). В нём уроки двух районов, соперники, учебник, аккаунты и партия с другом по ссылке. Рядом лежат требования, учебные материалы и промпты для дизайна.

Дизайн выбран, это «Тропа». Дальше прототип переписывается в приложение: [план и архитектура](docs/architecture/README.md).

## Документы

- **[Обучение](docs/learning/README.md)**: программа до 2 кю, фигуры, 9×9, дебют 19×19, позиционная игра, книга, источники
- [Требования](docs/01-requirements.md): цикл игры, районы, соперники, предметы, онлайн, первая версия
- [Экраны и интерфейс](docs/02-screens.md): что нужно на каждом экране, размеры, правила против нейрослопа
- [Задачи, уроки, модели](docs/03-content-and-models.md): источники, лицензии, калибровка соперников
- [Сервер](docs/04-server.md): аккаунты, партии по ссылке, замечания
- **[Архитектура](docs/architecture/README.md)**: модули и связи, дизайн-система, список для сверки, порядок переноса, [находки](docs/architecture/FINDINGS.md)

## Выбор стиля

Раздел остался от поиска стиля до «Тропы».

1. Откройте [пробу стилей](design/prompts/0-style-test.md): 5 стилей по 3 экрана.
2. Вставьте промпт в Gemini с Nano Banana 3. Если под заголовком указана доска, приложите эту картинку.
3. Выберите стиль. Смотрите на читаемость доски, лица и то, приятно ли провести здесь час.
4. Откройте файл выбранного стиля. Сделайте листы персонажей R1 и R2, затем остальные экраны. К каждому прикладывайте одну удачную картинку из пробы и добавляйте строку: `Match the visual style of the attached approved screen.`

| Стиль | Все 27 экранов |
|---|---|
| A. Вечернее аниме | [A-anime.md](design/prompts/A-anime.md) |
| B. Ночная гравюра | [B-hanga.md](design/prompts/B-hanga.md) |
| C. Бумажная диорама | [C-diorama.md](design/prompts/C-diorama.md) |
| D. Пиксельная ночь | [D-pixel.md](design/prompts/D-pixel.md) |
| E. Манга с одной краской | [E-manga.md](design/prompts/E-manga.md) |

Если картинка почти удалась, правьте её следующим сообщением, а не генерируйте заново: `Keep everything unchanged. Only …`

Генератор всё равно может сдвинуть камни или исказить буквы. Для выбора стиля это не страшно: в игре доску и текст рисует код.

## Как менять промпты

Стили лежат в [styles.mjs](design/tools/styles.mjs), экраны в [screens.mjs](design/tools/screens.mjs). После правки: `node design/tools/build-prompts.mjs`.

## Источники досок

- `board-9x9-match`: Го Сэйгэн — Миямото Наоки, 1968, [архив партий](https://homepages.cwi.nl/~aeb/go/games/index.html), общественное достояние
- `board-19x19-match`: Ясуда Сюсаку — Иноуэ Гэннан Инсэки, 1846, «ход покрасневших ушей», тот же архив
- `board-9x9-final`: партия из [go-ai](https://github.com/perewodchik/go-ai)
- `board-puzzle-corner`: задача [Go Game Guru](https://github.com/gogameguru/go-problems), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). SGF без изменений, картинка угла распространяется под той же лицензией
- `board-lesson-liberties`: учебная схема
- `board-joseki-33`: вторжение 3-3 под хоси, метки ходов сверены со [словарём OGS](https://online-go.com/joseki)
- `board-19x19-choice`: та же партия Сюсаку перед 127-м ходом, буквы поставлены для примера

## Как менять программу

Уроки лежат в [lessons.mjs](curriculum/lessons.mjs), фигуры в [life-status.mjs](tools/life-status.mjs). После правки: `node curriculum/build.mjs` и `node curriculum/shapes.mjs`.

Страницы книги лежат в [book.mjs](curriculum/book.mjs), её правила в [book-rules.md](curriculum/book-rules.md). Для сборки нужна распакованная копия Sensei's Library: `node curriculum/build-book.mjs <каталог>`.
