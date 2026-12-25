// Как событие называется по-русски. Инструмент для своих, поэтому без перевода.
import { districts, findLesson, manualIndex, notes, people, route, topics } from '@tropa/content'
import type { JourneyStep, StepData } from '@tropa/protocol'

const text = (value: StepData[string] | undefined): string => (value == null ? '' : String(value))
const personName = (id: string) => (Object.hasOwn(people, id) ? people[id as keyof typeof people].name : id)

const SCREENS: Record<string, string> = {
  trail: 'Тропа',
  book: 'Книга',
  drills: 'Задачи',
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
  manual: 'учебник',
  notes: 'записки',
}

/** Экран по адресу: «Книга, учебник, «Вам сказали «атари»». */
export function placeWords(path: string): string {
  const [screen = '', first, second] = path.split('/').map(decodeURIComponent)
  const name = SCREENS[screen] ?? (screen || 'Тропа')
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
      return 'Смесь задач'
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
  'POST /api/feedback': 'Замечание',
  'POST /api/fox/login': 'Вход в Fox',
  'POST /api/fox/do': 'Действие на Fox',
}
const COLORS: Record<string, string> = { B: 'чёрный', W: 'белый' }

export function gameWords(data: StepData): string {
  const who = data['foe'] ? `с ${personName(text(data['foe']))}` : ''
  const won = data['won'] === true ? 'победа' : data['won'] === false ? 'поражение' : 'без победителя'
  const moves = data['count'] ? `ходов ${data['count']}` : ''
  return [`Партия ${who}`.trim(), won, text(data['result']), moves].filter(Boolean).join(', ')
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
    done: () => `Пройдено: ${id}${data['again'] ? ', повторно' : ''}`,
    match: () =>
      `Партия началась: ${personName(text(data['foe']))}, ${data['size']}×${data['size']}, играет ${COLORS[text(data['me'])]}`,
    game: () => `${gameWords(data)}: ${text(data['moves'])}`,
    gift: () => `Получил записку «${id}»`,
    read: () => `Прочитал страницу «${manualIndex[id]?.title ?? id}»`,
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
  return (words[name]?.() ?? `${name} ${JSON.stringify(data)}`).replace(/\s+/g, ' ').trim()
}

export function durationWords(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds} с`
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes} мин` : `${Math.floor(minutes / 60)} ч ${minutes % 60} мин`
}
