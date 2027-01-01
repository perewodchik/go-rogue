# Данные

## Главное правило

**Форматы не меняются.** Прогресс в браузере, база сервера, адреса и ответы остаются прежними. Человек, который занимался в прежней версии, открывает новую и продолжает с того же места.

В памяти лежит та же запись, что и в браузере, только с типами: переводить её туда и обратно незачем, а слияние с сервером остаётся простым. Экраны не знают её полей там, где для них есть функция из `model`:

```mermaid
flowchart LR
  screens["Экраны"] <--> model["model: функции и типы"]
  model <--> v1["model/saved/v1.ts"]
  v1 <--> local[("tropa.v1 в браузере")]
  v1 <--> api["PUT /api/state"]
```

Если формат придётся поменять, рядом появится `v2.ts`, а экраны не изменятся. Номера задач и имена записок, на которые ссылается прогресс, выдаёт `packages/content/build/numbers.ts`.

## Прогресс игрока

Запись `tropa.v1`. Поле `skill.$` хранит служебное, в том числе недорешанную смесь.

```ts
interface SavedState {
  hero: { name: string; face: FaceId }
  done: Record<string, 1>            // шаги тропы, 'drill-<урок>', 'pos-<номер>'
  beat: Record<string, { w: number; l: number; h?: number; s?: number }>   // победы, поражения, фора, серия
  notes: string[]                    // русские названия записок
  read: Record<string, 1>
  fix: ({ lesson: string; i: number } | { lesson: string; step: number })[]
  games: SavedGame[]                 // не больше 60
  skill: Record<TopicId, Evidence> & { $?: SkillMeta }
  open: Record<string, OpenGame>     // не больше 6
  set: { theme; scene; board; stones: string; coords; sound; light: boolean }
  book?: { last?; note?; page?; num? }
  skip?: 'rules' | 'tea' | 'market'  // с чего начал
  miss?: Record<string, number>      // ошибки в задачах на дороге: с трёх их можно пропустить
  since?: number; zero?: number
}
```

Незнакомые поля не выбрасываем: их мог записать более новый клиент.

### Кому что принадлежит

| Поля | Хранилище | Кто пишет |
|---|---|---|
| `done`, `beat`, `notes`, `read`, `fix`, `open`, `book`, `skip` | `progress` | Занятия, через его функции |
| `skill` | `skills` | Только `record` из `model/skills` |
| `games` | `archive` | Только `addGame` |
| `set` | `settings` | Мастерская и «Вид» |
| `hero`, `since`, `zero` | `account` | Профиль, «Начать с нуля» |

Одно поле меняет одно хранилище.

## Что ещё лежит в браузере

| Ключ | Что |
|---|---|
| `tropa.v1` | Прогресс |
| `tropa.lang` | Язык |
| `tropa.sync` | Кто вошёл, номер версии, есть ли неотправленное |
| `tropa.guest` | Прогресс гостя, который был здесь до входа |
| `tropa.left.<логин>` | Неотправленный прогресс, если вход закончился с другого устройства |
| `tropa.ogs`, `tropa.pkce` | Вход в OGS |
| `tropa.bots.v1` | Счёт турниров между ботами |
| `tropa.study`, `tropa.study.trees` | Окно «Анализ»: место, раздел и выключатели; ветки и заметки последних двадцати досок |
| IndexedDB `tropa-feedback` | Черновик замечания, неотправленные, последние 60 снимков |

Все имена остаются. Доступ к ним есть только у `platform/storage.ts` и модуля, которому ключ принадлежит.

## Адреса

Свой сервер отдаёт страницу по любому из этих адресов, список первых слов общий: `PAGES` в `packages/protocol`. Что по адресу показать, решает приложение.

| Адрес | Экран |
|---|---|
| `/`, `/trail`, `/trail/<район>` | Тропа |
| `/book` | Полка |
| `/book/notes`, `/book/notes/<n>`, `/book/notes/c<глава>` | Записки |
| `/book/manual`, `/book/manual/c<часть>`, `/book/manual/<страница>` | Учебник |
| `/drills` | Задачи |
| `/drills/course`, `/drills/course/<занятие>` | Курс «Первые 20 ходов»: оглавление и занятие. Пройденное лежит в `read` под ключом `course/<занятие>` |
| `/drills/life` | Сборник Чо Чикуна «Жизнь и смерть». Какие сотни свёрнуты, помнит браузер: `tropa.life.open`. Решённое лежит в `read`: `life/<номер>`. Посмотрели решение: ключ не пишется |
| `/drills/life/senseis` | Сборник «Убить или спасти» из Sensei's Library. Решённое: `life-sl/<номер>`. Номера записаны в `curriculum/senseis/life-picked.json`, менять их нельзя |
| `/play`, `/play/friend`, `/play/live`, `/play/fox` | Играть |
| `/dev`, `/dev/design/<страница>`, `/dev/bots` | Разработка: каталог дизайн-системы и турнир ботов. Без отладки ведёт на тропу. Сюда же ведёт прежний `/play/bots` |
| `/me`, `/me/games`, `/me/games/<вид>`, `/me/skills`, `/me/studio`, `/me/settings` | Аккаунт. Прежний адрес мастерской `#studio` ведёт в `/me/studio` |
| `/me/login`, `/me/join` | Вход и регистрация, отдельная страница |
| `/g/<партия>` | Стол поверх вкладки «Играть»: партия по ссылке или запись |

Раньше раздел стоял после `#`: `/#g/<партия>`. Такие ссылки открывают то же место, и адрес сразу становится новым. Без своего сервера (файл на диске, Python, простой хостинг) страницу по адресу `/trail` никто не отдаст, там раздел по-прежнему стоит после `#`. Узнаёт это приложение по метке `tropa-server` со значением `2`: у сервера прежней версии там `1`.

Файлы сайта ищутся от корня (`siteUrl`), а не от адреса страницы: на `/trail/temple` сервер поправляет ссылки в странице, без сети то же делает `sw.js`.

```ts
type Route =
  | { screen: 'trail'; district?: DistrictId }
  | { screen: 'book'; at: BookPlace }
  | { screen: 'play'; section?: 'friend' | 'live' | 'fox' }
  | { screen: 'account'; tab?: 'games' | 'skills' | 'studio' | 'settings' | 'login' | 'join'; kind?: GameKind }
  | { screen: 'dev'; tool?: string; page?: string }
  | { screen: 'drills'; course?: true; lesson?: string; life?: LifeBookId }

parseAddress(path: string): Address  // неизвестное превращается в тропу
formatRoute(route: Route): string
```

Уроки, партии с персонажами и сюжет своего адреса не имеют, как и сейчас. Это занятия поверх экрана.

## Обмен с сервером

Полное описание адресов в [docs/04-server.md](../04-server.md). Типы оттуда переезжают в `packages/protocol`.

### Как прогресс попадает на сервер

```mermaid
sequenceDiagram
  participant M as model
  participant S as sync
  participant A as сервер
  M->>S: прогресс изменился
  S->>S: ждёт 1,5 с
  S->>A: PUT /api/state с номером версии
  alt номер совпал
    A-->>S: новый номер
  else на другом устройстве новее
    A-->>S: 409 и их версия
    S->>M: слить две версии
    S->>A: PUT /api/state ещё раз
  end
```

### Как сливаются две версии

| Данные | Правило |
|---|---|
| Пройденное, прочитанное, записки, ошибки | Объединить |
| Счёт с соперниками | Большее из двух |
| История партий | Объединить по номеру, оставить 60 новых |
| Незаконченные партии | Та, где больше ходов |
| Навыки | Объединить доказательства. Срок повторения берём у более позднего ответа |
| Имя, портрет, настройки | Из более новой версии. Своё имя побеждает, если его меняли здесь |
| «Начать с нуля» | Побеждает целиком: старое не возвращается |

Это чистая функция `mergeSaved(ours, theirs, theirsNewer)`. Её проверяем на сохранённых примерах.

### Партия по ссылке

Сервер после каждого события присылает партию целиком. Догонять после обрыва нечего: пришла новая, показали её. У каждой посылки растущий номер, опоздавшая старая не затрёт новую.

### Ошибки

Сервер присылает код, слова выбирает браузер на языке игрока. Список кодов один, в `protocol`. TypeScript не даст забыть перевод для нового кода.

## Контент

Главные типы. Диаграмма у уроков, книги и задач одна и та же:

```ts
interface Diagram {
  t?: string                          // подпись
  n: number                           // размер, 0 значит кусок большой доски
  b: Point[]; w: Point[]              // камни
  v: string[]                         // ходы: 'Bcb'
  l: string[]                         // буквы: 'dc:a'
  m: Point[]                          // метки
  land?: number                       // показать территорию
}
interface Lesson { id; t; skill; idea; d: Diagram[]; trap: Diagram | null; src: string[] }
interface Problem { id; n; b; w; v; alt: string[]; task: string; src: string }
interface Note { t; about; who; note: string | null; stage: number; page: string; parts?: string[] }
interface ManualPage { id; part; t; lead; topic?: TopicId; steps: ManualStep[]; miss?; try; see: string[]; from?: string }
interface Topic { id; g: TopicGroup; t; lessons; drills; pos; page: string; game?: true }
interface District { id; name; stage; chapter; people; teacher; scene; art; steps?: TrailStep[] }
```

Сейчас в данных: 176 уроков (103 написаны без статьи, их источник `packages/content/build/source/own-lessons.json`; доска там нарисована буквами, взята из задачи `problem` или пуста, `size`), из них 176 стоят на тропе; 68 записок, текст написан у 42; 59 страниц учебника в 7 частях; 10 позиций; 23 темы; 13 персонажей.

Сборка останавливается с понятным сообщением, если:

- ход в диаграмме невозможен или камень стоит на занятом пункте;
- шаг тропы ссылается на урок, задачу или страницу, которой нет;
- тема навыка указывает на несуществующий урок;
- у фразы нет перевода (предупреждение, не ошибка).

## База сервера

Таблицы `users`, `sessions`, `guests`, `games`, `history` и файлы замечаний остаются. Схема переезжает в `store/schema.ts`, рядом появляется номер версии (`PRAGMA user_version`), чтобы будущие изменения применялись по порядку. Перед первым запуском нового сервера на старой базе он делает её копию рядом.
