import type { Message } from '@tropa/i18n'
import type { Rung } from './levels.ts'

/** Что сказать о каждой ступени: сколько сделано и чего не хватает. */
export function factTexts([lessons, answers, mix, games]: [Rung, Rung, Rung, Rung]): Message[] {
  const empty = !lessons.need
  return [
    empty ? { t: 'Уроков пока нет' } : lessonsText(lessons),
    empty ? { t: 'Задачи появятся вместе с уроками' } : answersText(answers),
    mix.met
      ? { t: 'Верных ответов в смеси: {k}', v: { k: mix.have } }
      : { t: 'Верных ответов в смеси: {k} из {m}', v: { k: mix.have, m: mix.need } },
    gamesText(games),
  ]
}

const lessonsText = ({ skipped, have, need }: Rung): Message =>
  skipped
    ? { t: 'Уроки пропущены, их можно пройти в любое время' }
    : { t: 'Пройдено уроков: {k} из {m}', v: { k: have, m: need } }

function answersText({ kind, solved, all, have, need }: Rung): Message {
  if (kind === 'position')
    return solved
      ? { t: 'Доиграно с победой: {k} из {m}', v: { k: solved, m: all } }
      : { t: 'Нужна победа хотя бы в одной позиции' }
  const v = { k: have, m: need }
  return kind === 'quiz'
    ? { t: 'Вопросы уроков с первого раза: {k} из {m}', v }
    : { t: 'Задачи с первого раза: {k} из {m}', v }
}

function gamesText({ off, seen, have }: Rung): Message {
  if (off) return { t: 'В партиях пока не отслеживаем' }
  return seen
    ? { t: 'В партиях: {k} из последних {m}', v: { k: have, m: seen } }
    : { t: 'В ваших партиях такого случая ещё не было' }
}
