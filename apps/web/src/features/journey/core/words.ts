// Как событие называется по-русски. Инструмент для своих, поэтому без перевода.
import { districts, findLesson, manualIndex, notes, people, route, topics } from '@tropa/content'
import type { JourneyStep, StepData } from '@tropa/protocol'
import { skillWords } from './profile.ts'

const text = (value: StepData[string] | undefined): string => (value == null ? '' : String(value))
const personName = (id: string) => (Object.hasOwn(people, id) ? people[id as keyof typeof people].name : id)

const SCREENS: Record<string, string> = {
  trail: 'Тропа',
  book: 'Знания',
  drills: 'Практика',
  play: 'Партия',
  me: 'Аккаунт',
  dev: 'Разработка',
}
const SECTIONS: Record<string, string> = {
  friend: 'с другом',
  live: 'OGS',
  fox: 'Fox',
  games: 'партии',
  skills: 'навыки',
  studio: 'мастерская',
  settings: 'настройки',
  login: 'вход',
  join: 'регистрация',
  manual: 'справочник',
  notes: 'записки',
  course: 'курсы',
  life: 'сборник',
}

/** Экран по адресу: «Знания, справочник, «Вам сказали «атари»». */
export function placeWords(path: string): string {
  const [screen = '', first, second] = path.split('/').map(decodeURIComponent)
  // Курсы стоят в «Знаниях», адрес у них прежний.
  const name = SCREENS[first === 'course' ? 'book' : screen] ?? (screen || 'Тропа')
  if (!first) return name
  if (screen === 'trail') return `${name}, ${districts.find(({ id }) => id === first)?.name ?? first}`
  const inside =
    second && ((first === 'manual' ? manualIndex[second]?.title : notes[Number(second) - 1]?.title) ?? second)
  return [name, SECTIONS[first] ?? first, inside && `«${inside}»`].filter(Boolean).join(', ')
}

const lessonName = (id: string) => findLesson(id)?.title ?? id

/** Чем человек занялся. */
export function sitWords(data: StepData): string {
  const id = text(data['id'])
  switch (data['kind']) {
    case 'step': {
      const step = route.find((one) => one.id === id)
      const title = step && step.kind !== 'lesson' ? step.title : lessonName(id)
      const what = { lesson: 'Урок', story: 'Сцена', duel: 'Партия на тропе' }[text(data['what'])] ?? 'Шаг'
      return `${what} «${title}»`
    }
    case 'problems':
      return `Задачи урока «${lessonName(id)}»`
    case 'topic':
      return `Задачи по теме «${topics.find((topic) => topic.id === id)?.title ?? id}»`
    case 'mistakes':
      return 'Повторение ошибок'
    case 'mix':
      return 'Разминка'
    case 'position':
      return `Позиция ${Number(id) + 1}`
    case 'free':
      return `Партия: ${personName(id)}, ${data['size']}×${data['size']}`
    case 'resume':
      return 'Продолжение партии'
    case 'game':
      return 'Партия по ссылке или запись'
    case 'live':
      return 'Партия на OGS'
    case 'fox':
      return 'Партия на Fox'
    default:
      return 'Просмотр партии'
  }
}

export function causeWords(data: StepData): string {
  const by = text(data['by'])
  switch (data['how']) {
    case 'press':
      return `нажатие «${by}»`
    case 'browser':
      return 'кнопка браузера'
    case 'key':
      return `клавиша ${by}`
    case 'start':
      return 'открыл сайт'
    default:
      return 'само'
  }
}

const ASKS: Record<string, string> = {
  'POST /api/auth/register': 'Регистрация',
  'POST /api/auth/login': 'Вход',
  'POST /api/auth/logout': 'Выход',
  'POST /api/games': 'Приглашение в партию',
  'POST /api/games/:id/join': 'Сел за партию по ссылке',
  'POST /api/games/:id/do': 'Действие в партии по ссылке',
  'POST /api/auth/password': 'Смена пароля',
  'POST /api/auth/delete': 'Удаление аккаунта',
  'POST /api/auth/claim': 'Забрал прогресс гостя',
  'POST /api/auth/admin': 'Стал хозяином сайта',
  'POST /api/fox/logout': 'Выход из Fox',
  'POST /api/fox/forget': 'Забыл вход в Fox',
  'POST /api/ogs/login': 'Вход в OGS',
  'POST /api/ogs/logout': 'Выход из OGS',
  'POST /api/feedback': 'Замечание',
  'POST /api/fox/login': 'Вход в Fox',
  'POST /api/fox/do': 'Действие на Fox',
}
const COLORS: Record<string, string> = { B: 'чёрный', W: 'белый' }

export function gameWords(data: StepData): string {
  const foe = foeName(data)
  const who = foe && `с ${foe}`
  const won = data['won'] === true ? 'победа' : data['won'] === false ? 'поражение' : 'без победителя'
  const moves = data['count'] ? `ходов ${data['count']}` : ''
  return [`Партия ${who}`.trim(), won, text(data['result']), moves].filter(Boolean).join(', ')
}

const foeName = (data: StepData) => text(data['who']) || personName(text(data['foe']))
const HELP: Record<string, string> = {
  tea: 'чай, показать ход',
  sand: 'песок, вернуть ход',
  fan: 'веер, оценить счёт',
}
const SHARES: Record<string, string> = {
  copy: 'Скопировал',
  window: 'Отправил ссылку',
  file: 'Сохранил файл',
}
const color = (data: StepData) => COLORS[text(data['color'])] ?? ''

/** Помощь, пас и ходы соперника. */
const TABLE: Record<string, (data: StepData) => string> = {
  reply: (data) =>
    data['resign'] ? 'Соперник сдался' : `Соперник: ${color(data)} ${text(data['point']) || 'пас'}`,
  pass: () => 'Пас',
  refuse: (data) => `Сюда нельзя: ${text(data['point'])}${data['why'] === 'ko' ? ', ко' : ''}`,
  help: (data) => `Помощь: ${HELP[text(data['kind'])] ?? ''}, осталось ${data['left']}`,
  undo: () => 'Ход вернули',
  resign: (data) => `Сдался на ходу ${data['count']}`,
  resume: () => 'Не согласился со счётом, играет дальше',
  leave: (data) => `Ушёл из партии с ${foeName(data)} на ходу ${data['count']}`,
}
/** Профиль, навыки и настройки. */
const SELF: Record<string, (data: StepData) => string> = {
  profile: (data) =>
    `Профиль: около ${data['kyu']} кю, шагов ${data['done']} из ${data['of']}, партий ${data['games']}`,
  hero: (data) => (data['name'] ? `Сменил имя: ${data['name']}` : 'Сменил портрет'),
  set: (data) => `Настройка ${data['key']}: ${data['was']} → ${data['value']}`,
  lang: (data) => `Язык: ${data['was']} → ${data['lang']}`,
  level: (data) => `Навык вырос. ${skillWords(text(data['id']), text(data['to']))}`,
  fixed: (data) => `Исправил ошибку (${data['id']})`,
  share: (data) => SHARES[text(data['how'])] ?? 'Поделился',
  install: () => 'Установил как приложение',
  offline: () => 'Пропала сеть',
  online: () => 'Сеть вернулась',
}

/** Одно событие одной строкой. */
export function stepWords({ name, data = {} }: JourneyStep): string {
  const id = text(data['id'])
  const words: Record<string, () => string> = {
    start: () => `Открыл сайт: ${text(data['path'])}`,
    press: () => `Нажал «${text(data['label'])}» (${text(data['area'])})`,
    page: () => `Экран: ${placeWords(text(data['to']))}, ${causeWords(data)}`,
    sit: () => `${sitWords(data)}, ${causeWords(data)}`,
    rise: () => `Встал из-за стола через ${durationWords(Number(data['seconds']) * 1000)}`,
    step: () => `Шаг ${data['at'] ? `${data['at']} из ${data['of']}` : ''} ${text(data['title'])}`,
    stone: () => `Камень ${COLORS[text(data['color'])] ?? ''} ${text(data['point'])}`,
    answer: () =>
      `${data['ok'] ? 'Верный ответ' : 'Ошибка'}${data['first'] ? ' с первого раза' : ''} (${id})`,
    done: () =>
      id.startsWith('skip-')
        ? `Пропустил ветку ${id.slice(5)}`
        : `Пройдено: ${id}${data['again'] ? ', повторно' : ''}`,
    match: () =>
      `Партия началась: ${foeName(data)}, ${data['size']}×${data['size']}, играет ${COLORS[text(data['me'])]}`,
    game: () => `${gameWords(data)}: ${text(data['moves'])}`,
    gift: () => `Получил записку «${id}»`,
    read: () =>
      id.startsWith('course/')
        ? `Прошёл занятие курса «${id.slice(7)}»`
        : id.startsWith('recall/')
          ? `Вспоминал вариант «${id.split('/')[1]}»${id.endsWith('/ok') ? '' : ', с ошибкой'}`
          : `Прочитал страницу «${manualIndex[id]?.title ?? id}»`,
    skip: () => `Начал не с начала: ${text(data['level'])}`,
    reset: () => 'Начал прогресс заново',
    ask: () => {
      const what = `${ASKS[text(data['what'])] ?? text(data['what'])}${data['type'] ? ` (${data['type']})` : ''}`
      return data['ok'] ? what : `${what}: отказ ${text(data['code'])}`
    },
    login: () => 'Вошёл в аккаунт',
    logout: () => 'Вышел из аккаунта',
    hide: () => 'Свернул вкладку',
    show: () => 'Вернулся на вкладку',
    error: () => `Ошибка на странице: ${text(data['text'])} ${text(data['at'])}`,
  }
  const more = TABLE[name] ?? SELF[name]
  return (words[name]?.() ?? more?.(data) ?? `${name} ${JSON.stringify(data)}`).replace(/\s+/g, ' ').trim()
}

export function durationWords(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds} с`
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes} мин` : `${Math.floor(minutes / 60)} ч ${minutes % 60} мин`
}
