// Что говорят персонажи. О позиции говорим только то, что доказал перебор: см. curriculum/cho.
import type { LifeAnswer, LifeProblem, PersonId } from '@tropa/content'
import { i18n } from '@tropa/i18n'

/** Энсё ищет смерть групп, Фуми сшивает глаза заранее, Чжэн любит драку, а ко это драка. */
export const mentorOf = ({ goal }: LifeProblem): PersonId => (goal === 'kill' ? 'enso' : 'fumi')
export const KO_MASTER: PersonId = 'zheng'

export const goalText = ({ goal }: LifeProblem): string => {
  const { t } = i18n.now
  return goal === 'kill' ? t('Убейте белых') : t('Спасите чёрных')
}

/** Подсказка без ответа. */
export function hintText({ goal, hint, worth }: LifeProblem): string {
  const { t } = i18n.now
  if (worth < 3) return t('Чисто здесь не выйдет. Ищите ко.')
  if (hint === 'swap')
    return goal === 'kill'
      ? t('Представьте, что ходят белые. Куда бы они пошли, чтобы жить? Туда и вам.')
      : t('Представьте, что ходят белые. Куда бы они ударили? Займите это место первыми.')
  if (hint === 'outside')
    return goal === 'kill'
      ? t('Идите снаружи, от своих камней: белым станет тесно.')
      : t('Ищите ход рядом со своими камнями.')
  return goal === 'kill'
    ? t('Идите внутрь. Снаружи эту группу не взять.')
    : t('Ход, который спасает, стоит отдельно от ваших камней.')
}

const pick = (lines: readonly string[], n: number): string => lines[n % lines.length]!

/** Решено: слово персонажа и что стоит на доске. */
export function solvedText(problem: LifeProblem, { end, eyes }: LifeAnswer): { title: string; note: string } {
  const { t } = i18n.now
  const { goal, worth, seki, n } = problem
  if (end === 'ko')
    return {
      title: pick([t('Ко! Вот это по мне.'), t('Ко. Больше отсюда не выжать.')], n),
      note:
        worth === 1
          ? t('Это ко, и первую угрозу искать вам. Лучше здесь не бывает.')
          : t('Это ко, и первую угрозу искать белым. Лучше здесь не бывает.'),
    }
  if (goal === 'kill')
    return {
      title: pick([t('Тихо и чисто.'), t('Терпение победило.'), t('Дышать им больше нечем.')], n),
      note:
        worth === 3
          ? t('В углу изогнутая четвёрка. По правилам такая группа мертва, хотя её ещё не сняли.')
          : t('Белые мертвы: на любой их ход у вас есть ответ.'),
    }
  return {
    title: pick([t('Сшито крепко, не разойдётся.'), t('Тонкая работа.'), t('Жить будет!')], n),
    note: seki
      ? t('Это сэки. Глаз не хватает обоим, но кто нападёт первым, тот и потеряет камни.')
      : eyes
        ? t('Два глаза готовы.')
        : t('Чёрные живут: на любой ход белых есть ответ.'),
  }
}

interface Missed {
  problem: LifeProblem
  answer: LifeAnswer
  /** Сколько камней сняли белые последним ходом. */
  captured: number
  /** Белые встали туда, где был верный ход. */
  isShared: boolean
}
/** Ошибка, но доска ещё живая: чем ответили белые. */
export function missedText({ answer, captured, isShared }: Missed): string {
  const { t } = i18n.now
  if (!answer.reply) return t('Белые даже не ответили: этот ход им не мешает.')
  if (captured) return t('Белые ответили и сняли камни. Верный ход был другой.')
  if (isShared) return t('Белые заняли главное место. Их лучший ход часто и ваш.')
  return t('Белые нашли ответ. Верный ход был другой.')
}
/** Ошибка, и спасать уже нечего. */
export function lostText({ problem, answer, isShared }: Missed): string {
  const { t } = i18n.now
  const { goal, worth } = problem
  if (answer.end === 'ko') {
    if (worth === 4) return t('Дошло до ко. А здесь можно обойтись без него.')
    return t('Это ко хуже, чем могло быть.')
  }
  const end =
    goal === 'live'
      ? t('Чёрных уже не спасти: на любой ход у белых есть ответ.')
      : answer.eyes
        ? t('У белых два глаза, группа живёт.')
        : t('Белые живут: на любой ваш ход у них есть ответ.')
  return isShared ? `${end} ${t('Главное место заняли они, а могли вы.')}` : end
}
