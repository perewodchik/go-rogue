import { i18n, type Values } from '@tropa/i18n'
import { ServerError } from './http.ts'

type Phrase = { t: string; v?: Values }
const WORDS: Record<string, Phrase> = {
  offline: { t: 'Нет связи с сервером.' },
  auth: { t: 'Нужно войти в аккаунт.' },
  none: { t: 'Не найдено.' },
  big: { t: 'Слишком большой запрос.' },
  origin: { t: 'Откройте сайт заново: адрес страницы изменился.' },
  login_form: { t: 'От 3 до 20 знаков: буквы одного алфавита, цифры, _ и -.' },
  login_taken: { t: 'Такой логин уже занят.' },
  login_bad: { t: 'Логин или пароль не подходят.' },
  password_short: { t: 'Нужно хотя бы 8 знаков.' },
  password_long: { t: 'Не длиннее 200 знаков.' },
  password_weak: { t: 'Такой пароль подбирают первым. Придумайте другой.' },
  password_bad: { t: 'Пароль не подходит.' },
  turn: { t: 'Сейчас не ваш ход.' },
  stale: { t: 'На доске уже другое. Посмотрите ещё раз.' },
  illegal: { t: 'Сюда ходить нельзя.' },
  phase: { t: 'Сейчас этого сделать нельзя.' },
  time: { t: 'Время вышло.' },
  seat: { t: 'Вы не играете в этой партии.' },
  taken: { t: 'Место уже занято.' },
  undo_wait: { t: 'Просьба уже отправлена.' },
  undo_refused: { t: 'Соперник не согласился вернуть ход.' },
  undo_none: { t: 'Возвращать нечего.' },
  early: { t: 'Партия только началась: её можно отменить.' },
  late: { t: 'Партию уже нельзя отменить.' },
  many_games: { t: 'Слишком много незаконченных партий. Закончите или отмените старые.' },
  terms: { t: 'Такие условия не подходят.' },
  empty: { t: 'Напишите хотя бы пару слов.' },
  shot_bad: { t: 'Снимок не похож на картинку.' },
  shot_big: { t: 'Снимок больше 8 МБ.' },
  full: { t: 'Место для замечаний закончилось.' },
}

function pause(seconds: number): Phrase {
  if (seconds < 60)
    return {
      t: 'Слишком часто. Подождите {n} секунду.|Слишком часто. Подождите {n} секунды.|Слишком часто. Подождите {n} секунд.',
      v: { n: seconds },
    }
  return {
    t: 'Слишком много попыток. Подождите {n} минуту.|Слишком много попыток. Подождите {n} минуты.|Слишком много попыток. Подождите {n} минут.',
    v: { n: Math.ceil(seconds / 60) },
  }
}

/** Что случилось, на языке игрока. */
export function errorText(error: unknown): string {
  const { now } = i18n
  if (!(error instanceof ServerError)) return now.t('Не получилось')
  if (error.code === 'slow') return now.phrase(pause(error.body.wait || 5))
  return now.phrase(WORDS[error.code] ?? { t: 'Сервер не справился. Попробуйте ещё раз.' })
}
