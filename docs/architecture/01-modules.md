# Модули

У каждого модуля четыре вещи: за что отвечает, что даёт другим, от чего зависит, откуда переносится. Подписи функций ниже это краткий пересказ, точные типы в коде.

- [Пакеты](#пакеты): `go`, `engine`, `board`, `ui`, `content`, `i18n`, `protocol`
- [Приложение](#приложение): `platform`, `model`, `table`, `app`
- [Экраны](#экраны)
- [Сервер](#сервер)

## Пакеты

### `packages/go`

Правила го. Не знает ни про экран, ни про соперника.

```ts
type Color = 'B' | 'W'
type Point = string                    // 'aa'…'ss', как в SGF
interface Position { size: number; black: Point[]; white: Point[] }
interface Move { color: Color; point: Point | null }   // null это пас

class Board { play(move): PlayResult; refusal(color, p); group(p); liberties(p); remove(ps); copy() }
type PlayResult = { ok: true; captured: Point[] } | { ok: false; why: 'ko' | 'suicide' | 'taken' }

replay(setup, moves): Board            // доска после любого числа ходов
score(board, dead, komi): Score        // площадь, камни, коми, всего, территория обоих
enclosedLand(board)                    // территория для диаграмм урока
handicapPoints(size, count): Point[]
parseSgf(text): SgfRecord              // ошибка SgfError с причиной; слова подбирает экран
class Grid                             // та же доска числами, для движка
```

Внутри доска остаётся массивом чисел: движку нужна скорость. Наружу выходят буквы и цвета, поэтому перевод `1 → 'B'`, который сейчас повторён в шести файлах, живёт в одном месте. `score` заменяет четыре одинаковых подсчёта: в партии с персонажем, с другом, на OGS и на сервере.

*Зависит от:* ничего. *Откуда:* `core/go.js` (доска, фора), `core/sgf.js`, `server/lib/rules.mjs` (подсчёт).

### `packages/engine`

Соперник и оценка позиции.

```ts
interface Engine {
  move(req: { board; color; komi; style: Style; ms: number }, signal): Promise<EngineMove>
  settle(board, toMove): Promise<Settled>      // мёртвые камни и счёт
  calm(board): Promise<boolean>                // можно ли уже считать
  ownership(board): Promise<Float32Array>      // чей пункт в конце, нужно навыкам
}
createWorkerEngine(): Engine      // в браузере, отдельный поток
createInlineEngine({ random? }): Engine   // проверки, сервер, страница открыта как файл
```

Сейчас движок думает в том же потоке, где рисуется экран, и каждые 7 мс уступает место. В отдельном потоке уступать не нужно. Поэтому за те же 1,4 с он успеет чуть больше, и соперники могут стать немного сильнее. Чтобы сохранить нынешнюю игру, предел по числу вариантов (`n` в характере) остаётся прежним.

`random` передаётся снаружи: с одинаковым началом движок делает одинаковые ходы, и новый код можно сверить со старым ход в ход.

*Зависит от:* `go`. *Откуда:* `core/go.js` (вторая половина), `T.engine` из `ui/match.js`.

### `packages/board`

Рисунок доски, камней и сцены. Рисует на холсте, React нужен только тонким обёрткам `<BoardCanvas>` и `<MiniBoard>`.

```ts
class BoardView { setView(v); setStones(b, w); place(p, c, opts); remove(ps, to); marks(list); … }
interface Scene {                       // то же и ещё чаши: экран партии знает только это
  setView(v); setStones(b, w); place(p, c, opts): Promise<void>; remove(ps): Promise<void>
  marks(list); territory(t); ghost(p, c); pick(x, y): Point | null; spotOf(p): Spot
  bowls(info); setLook(settings); redraw(); destroy()
}
interface SceneDef { id; name; note; image?; sample?; mount(host, context): Scene }
boardLooks, stoneLooks, scenes          // добавить вид = одна запись
```

| Папка | Что внутри |
|---|---|
| `looks/` | Описания досок и камней: только цвета и числа |
| `matter/` | Дерево, лак, раковина и сланец, тени, чаши. Считаются по точкам |
| `view/` | Доска на холсте: сетка, камни, полёт, метки, территория, кадр |
| `scenes/` | Восемь сцен и общая плоская основа со светом и чашами |
| `react/` | Обёртки для экранов и маленькая доска картинкой |

Настройки игрока, звук и рисунки приходят снаружи: `setLook`, `onKnock`, `image`. Место доски на сцене задаёт экран переменной `--board-inset`. Тяжёлая сцена, например трёхмерная, может загрузить свою библиотеку внутри `mount`.

*Зависит от:* `go`. *Откуда:* `core/board.js`, `core/matter.js`, `core/scene.js`, `scenes/tables.js`, `themes/boards.js`, `themes/stones.js`.

### `packages/ui`

Дизайн-система: переменные, темы, компоненты. Описана в [03-design-system.md](03-design-system.md). Не знает про го и про прогресс: компоненту передают готовые тексты.

*Зависит от:* React. *Откуда:* `css/base.css`, общие куски остальных стилей, `themes/districts.js`, значки из всех экранов.

### `packages/content`

Всё, что написано автором: уроки, задачи, книга, учебник, темы навыков, районы, шаги тропы, персонажи, реплики, сюжет.

```ts
lessons: Lesson[]; problems: Record<string, Problem[]>; positions: PlayPosition[]; program: Stage[]
lessonSteps(lesson): LessonStep[]; problemSteps(lesson)   // показать, решить, выбрать, снять мёртвых
notes: Note[]; loadManual(): Promise<Manual>; manualIndex   // учебник загружается, когда его открыли
districts; route; people; heroes; stories; rivalLines; topics; topicGroups
```

`src/data/*.json` пишут руками: районы, люди, сюжет, реплики, темы. `src/data/built/*.json` собирает `npm run content` из `curriculum/` и `build/source`, руками их не правят.

Данные в JSON, типы рядом. Сборка из `curriculum/` проверяет каждую позицию доской из `go`: ход возможен, камень стоит на пустом месте, задача решается. Сейчас это делают два отдельных скрипта.

*Зависит от:* `go`. *Откуда:* `data/content.js`, `data/manual.js`, `data/topics.js`, `data/world.js` (кроме функций прогресса), `tools/build-data.mjs`, `curriculum/build-textbook.mjs`.

### `packages/i18n`

```ts
const { t, lang } = useI18n()
t('Ход {k}', { k: 12 })
t('{n} урок|{n} урока|{n} уроков', { n: 3 })

type Message = string | { t: string; v?: Record<string, unknown> }   // фраза, которую переведут позже
```

`Message` нужен там, где фразу сохраняют: итог партии в истории записан один раз, а читают его на любом языке. Способ тот же, что сейчас: ключ это русская строка (почему стоит подумать о другом, см. находку 5). Словари английского и китайского загружаются, когда выбран язык.

Проверка `npm run i18n` находит непереведённое, лишнее, сломанные подстановки и неверное число форм.

*Зависит от:* ничего. *Откуда:* `core/i18n.js`, `i18n/`, `tools/i18n.mjs`.

### `packages/protocol`

Типы запросов, ответов и ошибок. Браузер и сервер берут их отсюда, поэтому разойтись не могут.

```ts
interface Api {
  'GET /api/me': { res: { me: User | null; guest: Guest | null; state?; rev? } }
  'POST /api/games': { req: NewGame; res: { game: GameView; you: Color | null } }
  …
}
type ErrorCode = 'auth' | 'taken' | 'conflict' | 'slow' | …
```

*Зависит от:* `go` (только типы). *Откуда:* `docs/04-server.md`, `server/server.mjs`, `core/api.js`.

## Приложение

### `platform`

Единственное место, где приложение трогает браузер напрямую.

| Файл | Что даёт |
|---|---|
| `storage.ts` | Чтение и запись с запасным вариантом, если хранилище запрещено |
| `http.ts` | Запросы по типам из `protocol`, живой поток событий, повтор связи |
| `site.ts` | Есть ли свой сервер и умеет ли он адреса, корень сайта `siteUrl` |
| `sound.ts` | Стук камня и четыре ноты |
| `clipboard.ts`, `share.ts`, `download.ts` | Скопировать, поделиться, сохранить файл |
| `page-shot/` | Снимок страницы для замечания: `shootPage`, запасной `shootScreen`, имена закрывает `hideNames`. Там же последние ошибки страницы, `watchErrors` |
| `motion.ts` | Просит ли система меньше движения |
| `offline.ts` | `keepOffline`: приложение открывается без сети. Список файлов складывает `apps/web/build/offline.ts` при сборке |

*Откуда:* звук из `core/state.js`, связь из `core/api.js`, `core/shot.js`, помощники из `ui/friend.js`.

### `model`

Что приложение знает об игроке. Без разметки, проверяется без браузера.

Запись одна (`saved/store.ts`), потому что формат `tropa.v1` один и сливать его с сервером надо целиком. Файлы ниже это её хозяева: каждый меняет только свои поля. Экраны читают через `useSaved((state) => …)`, а меняют через функции.

| Хранилище | За что отвечает | Что умеет |
|---|---|---|
| `progress` | Пройденные шаги, счёт с соперниками, записки, прочитанное, ошибки, незаконченные партии, закладка | `finishStep`, `skipTo`, `addMistake`, `dropMistake`, `saveOpenGame`, `giveNote`, `markRead`, `setDuelRecord`, `startOver` |
| `skills` | 23 темы и ступени. `spotting/` ищет приёмы в сыгранных партиях | `skillOf(state, topic, now)`, `nextAdvice`, `chooseMix`, `chooseTasks`, `record(evidence)`, `watchGames` |
| `archive` | История партий | `addGame(record)`, `findGame(state, id)`, `onGameAdded` |
| `settings` | Сцена, доска, камни, тема, координаты, свет, звук | `setSetting(key, value)`, `knock`, `chime` |
| `account/` | `identity` кто вошёл, `session` вход, выход и аккаунт, `sync` отправка прогресса и слияние версий, `start` запуск | `useAccount`, `login`, `register`, `logout`, `claimGuest`, `accountReady` |
| `player`, `friend-game` | Имя и портрет человека, запись партии с человеком | `playerName`, `setHero`, `rememberGame` |
| `trail` | Вычисления по пути: текущий шаг, состояние шага, район, уровень | чистые функции от `progress` |

Событий с именами-строками больше нет. Кому нужно, тот подписан на хранилище. Что было раньше и чем стало:

| Событие прототипа | Теперь |
|---|---|
| `state`, `set:*`, `theme`, `lang`, `user` | Подписка на `progress`, `settings`, `i18n`, `account` |
| `lesson`, `answer`, `pos` | `record(…)` |
| `game` | `addGame(…)`, от него узнают `skills` и `sync` |
| `scene` | Внутреннее дело `table` |

*Зависит от:* `content`, `engine`, `platform`, `protocol`. *Откуда:* `core/state.js`, `core/skills.js`, `core/api.js`, функции прогресса из `data/world.js`.

### `nav`

Где человек сейчас и как попасть в другое место. Экраны зовут эти функции и ничего не знают друг о друге.

| Файл | Что делает |
|---|---|
| `places.ts` | Типы `Route` (экран со своим адресом) и `Activity` (занятие поверх него) |
| `routes.ts` | Адрес в экран и обратно, список в [02-data.md](02-data.md#адреса) |
| `address-bar.ts` | Строка браузера: обычный адрес со своим сервером, после `#` без него. `hrefOf` для ссылок, `fullAddress` для друга |
| `navigation.ts` | `go`, `open`, `openGame`, `close`, `settle` (экран уточнил, что показывает), кнопка «Назад», куда вернуться (`origin`) и какой шаг только что пройден (`fresh`) |
| `escape.ts` | `useEscape`: Escape закрывает то, что открыли последним |

*Зависит от:* ничего, кроме типов `content` и `protocol`. *Откуда:* `T.go`, `T.from`, `T.justDone` из `ui/shell.js`.

### `table`

Стол: общая часть урока, задачи, партии, записи и мастерской.

```ts
class TableController {                 // доска без React: помнит позицию, сцена её только показывает
  attach(scene); lay(diagram, line?); show(board, last?); setView(view)
  put(point, color): Promise<number>; lift(points); marks(list); territory(land); seats(me)
  askMove(color, signal?): Promise<Point>
}
class Desk {                           // одно занятие: доска, лист и порядок событий
  table; signal
  say(content); ask(content): Promise<Choice>; sleep(ms); nope(); cheer()
  run(scenario); leave()
}
```

Занятие пишется обычной функцией: `await desk.table.askMove('B')`, `await desk.ask({ title, go })`. Когда человек уходит, любое такое ожидание прерывается, поэтому проверять после каждого шага, не ушёл ли он, не нужно.

| Компонент | Что рисует |
|---|---|
| `TableScreen` | Окно со сценой, выход, «Вид», лист |
| `SceneHost` | Выбранная сцена и её смена посреди партии |
| `Sheet`, `DeskSheet` | Лист: заголовок, текст, шаги, варианты, кнопки. На узком экране снизу |
| `PairSheet`, `SheetEnd` | Лист партии с человеком и записи, кнопки внизу |
| `Players` | Две дощечки игроков: имя, сила, часы или счёт, чей ход |
| `Tally` | Таблица очков |
| `LookTray`, `LookPicker`, `LookSwitches` | «Вид»: сцена, доска, камни, удобство. Те же образцы в мастерской и на аккаунте |
| `LangPicker` | Выбор языка: на аккаунте и на приглашении |

Доской можно управлять с клавиатуры, диктор читает пункт под меткой.

*Зависит от:* `board`, `ui`, `model`, `nav`. *Откуда:* `ui/table.js`, повторы из `match.js`, `friend.js`, `live.js`.

### Партия

Партия с персонажем и партия с человеком устроены по-разному, и общего у них меньше, чем казалось. Персонажу некуда спешить: ход человека, ход соперника, подсчёт, итог и разбор идут по порядку, как шаги урока. Поэтому это сценарий за столом, `playMatch` в `features/match`: `Game` хранит доску, запись и очередь, `Match` лист и нажатые кнопки, а каждая часть партии лежит в своём файле. Общие с остальными партиями `Tally` и ожидание «кнопка или пункт на доске», `desk.askOrPoint`.

Партией с человеком управляет сервер, и события приходят когда угодно. Таких партий две, и общего договора у них нет: наш сервер присылает всю партию целиком, OGS присылает отдельные события, а просьбы, согласие и часы устроены иначе. Общий интерфейс пришлось бы заполнять полями «есть только у одного». Поэтому каждый экран держит свою сессию, а общими остались стол и лист: `PairSheet`, `Players`, `PlayersStatus`, `Tally`, `SheetEnd`.

- `FriendSession` в `features/friend/table`: последний присланный снимок партии и действия, доску ведёт `BoardFollower`.
- `OgsGame` в `features/ogs/core`: партия по событиям OGS, без экрана. На неё подписываются `LiveSession` (стол) и живая доска в списке.

| Сессия | Откуда ходы | Часы | Кто считает | Своё, чего нет у других |
|---|---|---|---|---|
| `FriendSession` | наш сервер | сервер | оба игрока | Приглашение, переписка, «Ещё раз» |
| `LiveSession` | OGS | OGS | оба игрока | Боты, рейтинг, просмотр чужих партий |

Порядок у обеих один:

```mermaid
stateDiagram-v2
  state "end" as fin
  [*] --> loading
  loading --> waiting: нет второго игрока
  loading --> play
  waiting --> play: соперник сел
  waiting --> fin: отменили
  play --> count: два паса
  count --> play: играем дальше
  count --> fin: счёт принят
  play --> fin: сдача, время, первый камень
  fin --> [*]
```

## Экраны

Каждый живёт в `features/<имя>/` и устроен одинаково: сессия, экран, части, стили.

| Папка | Экран | Главное внутри | Откуда |
|---|---|---|---|
| `trail` | Тропа | `layout/` раскладка дороги, чистые функции от шагов и ширины; `landscape/` холмы, река, сценки; `gates/` ворота и полёт; `Road` дорога с камнями и карточкой; `NextStep`, `Journey` боковые колонки; `arrival.ts` куда смотрит тропа, когда на неё пришли | `ui/trail.js`, `ui/land.js`, `ui/gate.js`, `data/scenery.js`, `ui/story.js` частично |
| `story` | Сюжет | `story` порядок реплик и ответы, `StoryScreen` | `ui/story.js` |
| `lesson` | Урок и задачи за столом | `show`, `solve`, `questions` виды шагов, `refute` ответ на неверный ход, `lesson`, `problems`, `mix` занятия целиком | `ui/lesson.js` |
| `drills` | Вкладка «Задачи» | `choose-main` какое дело главное, `next-lesson` что добавит урок, `topic-tasks` счёт по теме, `TopicCard`, `MainBanner` | `ui/drills.js` |
| `play` | Вкладка «Играть» | Соперники, условия, разделы. Их содержимое дают `friend`, `ogs` и `fox` через `app` | `ui/play.js` |
| `match` | Партия с персонажем | `scenario` партия по порядку, `player-turn` ход и помощь, `rival-turn` ход соперника, `count` подсчёт и спор, `finish` что записать, `handicap-rule` авто-фора, `lines` реплики, `moments` и `review` разбор | `ui/match.js` |
| `bots` | Турнир ботов, инструмент вкладки «Разработка» | `core/` расписание, партия, рейтинг Эло и вывод о порядке, `stage/` доска и управление, `results/` таблица и лестница | новое |
| `dev` | Вкладка «Разработка» | Список инструментов и подсказка про F1. Сами инструменты перечислены в `app/dev-tools.tsx`: новый это папка в `features` и строка там | новое |
| `design` | Каталог дизайн-системы, инструмент вкладки «Разработка» | `pages` список страниц, по папке на страницу; `parts/` лист, образец, «как надо и как не надо», копирование имени; `controls/forced-states` показывает кнопку наведённой и нажатой по её настоящим стилям | новое |
| `friend` | Партия по ссылке | `pane/` вкладка: условия, приглашение, начатые партии, как запустить сервер; `table/` стол: `FriendSession` связь и действия, `BoardFollower` метки и земля на доске, `news` и `status` что сказать, `GameSheet` лист от первого хода до итога, `HostCard` и `GuestCard` приглашение | `ui/friend.js` |
| `ogs` | OGS | `core/` без экрана: `session` вход и лампочка, `login`, `link` связь, `api`, `seek` поиск и вызов, `lists`, `OgsGame` партия по событиям, `clock`, `record`; `table/` стол: `LiveSession`, `GameSheet`, `OverSheet`, `status`; `lobby/` вкладка: `QuickGame`, `LoginCard`, `LiveNow` | `core/ogs.js`, `ui/live.js` |
| `fox` | Fox | `core/`: `session` что происходит на Fox, поток от своего сервера и действия, `halls` выбранный зал, `clock`, `words` сила, залы и итоги словами, `record`; `lobby/` вкладка: `LoginCard`, `SearchCard`, `Hints` о рисках; `table/` стол: `FoxTable` ход и доска, `GameSheet`, `OverSheet`, `status` | новое |
| `records` | Запись партии | `player` какой ход на доске, `ReplayScreen`, `replays` записи из истории, с сервера и из SGF в одном виде, `LinkedGameScreen` что лежит по адресу `/g/<номер>`, `SgfCard` открыть файл | `ui/live.js`, `ui/me.js` |
| `book` | Книга | `shelf/` полка, `spread/` разворот с закладками, общий для обеих книг, `notes/` записки, `manual/` учебник, `player/` проигрыватель ходов, `draft/` черновик новых записок для вкладки «Разработка» | `ui/book.js` |
| `skills` | Навыки | `SkillsScreen` темы и ступени, `SkillsBrief` они же на обзоре аккаунта, `NextTopic` совет, `TopicDetails` подробности темы | `ui/skills.js` |
| `account` | Аккаунт | `home/` обзор: карточка с тропой, совет, навыки, последние партии; `settings/` настройки; `entry/` вход и регистрация; `games/` история партий | `ui/me.js` |
| `studio` | Мастерская, раздел аккаунта | `StudioScreen` живой стол и образцы, общие с «Видом» | `ui/studio.js` |
| `feedback` | Замечание | `core/`: `draft` черновик, `box` хранилище браузера, `delivery` очередь отправки, `context` что было на экране, `marks` пометки, `save-file`; `form/`: `Feedback` кнопка и F2, `FeedbackForm`, `ShotPart` и `MarkPad` снимок и рисование, `BigShot`, `MyNotes` | `ui/feedback.js` |

Двум экранам нужно показать кусок третьего: на обзоре аккаунта видны навыки, на вкладке «Играть» раздел с другом. Импортировать друг друга им нельзя, поэтому `app` передаёт готовый кусок: `<AccountScreen skills={<SkillsBrief />} />`. Так же по адресу партии: её ищет `records`, а стол для двоих ему передаёт `app` из `friend`.

### `app`

| Файл | Что делает |
|---|---|
| `main.tsx` | Запуск: язык, тема, прогресс, связь с сервером, первый экран |
| `activities.tsx` | Какое занятие какой экран открывает |
| `theme.ts` | Чьи цвета на странице |
| `Menu.tsx` | Полотна, название, плашка аккаунта |
| `pages.tsx` | Какому адресу какой экран |
| `App.tsx`, `PageFrame.module.css` | Меню, страница, занятие поверх неё, замечание |
| `shortcuts.ts` | Escape, F2, рамка фокуса |

Когда занятие закончено, оно само говорит `nav`, что дальше: `markFresh(step)` кладёт камень на тропу, `close()` возвращает на прежний экран, `open()` начинает следующий шаг.

*Откуда:* `ui/shell.js`, `index.html`.

## Сервер

Код уже поделён разумно, поэтому переносится почти как есть: типы, короткие строки, общие правила из `packages/go`.

| Файл | Что делает |
|---|---|
| `main.ts`, `settings.ts` | Запуск и ключи: порт, `--lan`, `--open`, `--proxy`, `--data`, `--site` |
| `admin.ts` | Хозяйство: `npm run admin -- users`, `password`, `feedback`, `backup` |
| `services.ts`, `api.ts` | Собирают разделы и передают запрос нужному |
| `http/` | Адреса, тело запроса, проверка источника, ограничение частоты, раздача файлов |
| `accounts/` | Регистрация, вход, сессии, гости, пароль, прогресс. `visitor.ts` отвечает, кто пришёл с запросом |
| `games/state.ts`, `rules.ts`, `clock.ts`, `position.ts` | Партия, действия за доской, часы, счёт. Без сети и базы |
| `games/rooms.ts`, `room.ts` | Партии в памяти, кто за доской, живой поток, таймеры |
| `games/games.ts`, `owners.ts` | Позвать, сесть, ещё раз; что происходит с партиями, когда человек меняет имя или удаляет аккаунт |
| `games/history.ts`, `note.ts` | История и записи, присланные браузером |
| `advice/` | Подсказки KataGo: процесс, вопросы и ответы, установка `npm run katago`. Приложение спрашивает через `model/coach.ts`, а без программы думает само |
| `fox/` | Партия на Fox, см. [04-server.md](../04-server.md#fox). `wire`, `frames` чтение и запись байтов; `names` номера сообщений; `Link` соединение, `enter` вход, `Gate` письма и пульс; `Search` поиск; `opening`, `clock`, `ending`, `FoxTable` партия; `FoxSession` один человек, `Foxes` все, `FoxLogins` запомненные входы |
| `feedback/` | Замечания по файлам, `INDEX.md` |
| `store/` | База, схема, переходы между версиями |

Каждый раздел отдаёт `routes.ts`: обработчики с типами из `protocol`, поэтому забытый или лишний адрес не пройдёт проверку типов.

Зависимостей по-прежнему нет, поэтому серверу нужен только Node. База та же, прежний файл открывается без переделки.

*Зависит от:* `protocol`, `engine` (подсказка мёртвых камней), `go`. *Откуда:* `server/`.

## Панель разработчика

`features/debug` смотрит в партию через `desk.match` (договор `MatchInsight` в `table/insight.ts`), а в урок через `desk.right`. Сама партия о панели не знает: панель заглядывает в неё пять раз в секунду. Вмешательство идёт через `Match.interrupt`: текущий ход прерывается, партия меняется, и цикл в `scenario.ts` решает заново, чей ход. Тем же прерыванием сдаются, пока соперник думает. Счёт и лучшие ходы считает отдельный движок, чтобы не отнимать время у соперника. Поверх доски панель рисует через `TableController.overlay`.
