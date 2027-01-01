// Что говорят персонажи. О позиции говорим только то, что доказал перебор: см. curriculum/cho.
import type { LifeAnswer, LifeBookId, LifeProblem, PersonId } from '@tropa/content'
import { i18n } from '@tropa/i18n'

/** Энсё ищет смерть групп, Фуми сшивает глаза заранее, Чжэн любит драку, а ко это драка. */
export const mentorOf = ({ goal }: LifeProblem): PersonId => (goal === 'kill' ? 'enso' : 'fumi')
export const KO_MASTER: PersonId = 'zheng'

export const goalText = ({ goal, target }: LifeProblem): string => {
  const { t } = i18n.now
  if (target) return goal === 'kill' ? t('Снимите отмеченные камни') : t('Спасите отмеченные камни')
  return goal === 'kill' ? t('Убейте белых') : t('Спасите чёрных')
}

/** Об этих номерах предупреждает сам составитель. */
const UNSOLVABLE = [218, 533]
/** Почему номер в сборнике Чо Чикуна пустой. */
export const gapText = (n: number): string =>
  UNSOLVABLE.includes(n)
    ? i18n.now.t('Этой задачи нет: составитель сборника предупреждает, что она не решается.')
    : i18n.now.t(
        'Задачи пока нет: программа не смогла надёжно проверить ответ. Без проверки мы задачу не показываем.',
      )

/** 228, 229, 230 это 228–230. */
const inRanges = (numbers: readonly number[]): string =>
  numbers
    .filter((n) => !numbers.includes(n - 1))
    .map((first) => {
      const last = numbers.find((n) => n >= first && !numbers.includes(n + 1))!
      return last > first ? `${first}–${last}` : `${first}`
    })
    .join(', ')

/** Строка под карточками: каких номеров нет и почему. */
export function missingText(numbers: readonly number[]): string {
  const { t } = i18n.now
  const unsolvable = numbers.filter((n) => UNSOLVABLE.includes(n))
  const unchecked = numbers.filter((n) => !UNSOLVABLE.includes(n))
  return [
    unchecked.length &&
      t('Пропущено: {list}. Ответ пока не удалось надёжно проверить.', { list: inRanges(unchecked) }),
    unsolvable.length &&
      t('Пропущено: {list}. Составитель предупреждает, что решения нет.', { list: inRanges(unsolvable) }),
  ]
    .filter(Boolean)
    .join(' ')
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

interface BookWords {
  /** На карточке в «Практике». */
  title: string
  about: string
  /** На странице сборника. */
  heading: string
  intro: string
  credits: string
}
export function bookWords(book: LifeBookId): BookWords {
  const { t } = i18n.now
  if (book === 'cho')
    return {
      title: t('Задачи на жизнь и смерть'),
      about: t(
        'Девять сотен из книги Чо Чикуна, часть номеров пока пустая. Белые отвечают на каждый ваш ход.',
      ),
      heading: t('Жизнь и смерть'),
      intro: t(
        'Группа живёт, если может построить два глаза. Если не может, её рано или поздно снимут с доски. Здесь девятьсот номеров из «Энциклопедии жизни и смерти» Чо Чикуна: спасайте чёрных и убивайте белых. Где ответ ещё не проверен, номер пустой.',
      ),
      credits: t(
        'Позиции: Чо Чикун, «Энциклопедия жизни и смерти», часть 1. Ответы посчитаны перебором, первые две сотни сверены с разборами на OGS.',
      ),
    }
  return {
    title: t('Убить или спасти'),
    about: t('Задачи из Sensei’s Library, от простых к трудным. Белые отвечают на каждый ваш ход.'),
    heading: t('Убить или спасти'),
    intro: t(
      'Сначала простые: часто хватает одного верного хода. Чем дальше, тем больше ходов придётся считать. Спасайте чёрных и убивайте белых.',
    ),
    credits: t(
      'Позиции: участники Sensei’s Library, Open Content License. Доски повёрнуты, в части задач цвета поменяны местами. Ответы посчитаны перебором, верный ход тот же, что на странице задачи.',
    ),
  }
}

const pick = (lines: readonly string[], n: number): string => lines[n % lines.length]!

/** Решено: слово персонажа и что стоит на доске. */
export function solvedText(
  problem: LifeProblem,
  { end, eyes, bent }: LifeAnswer,
): { title: string; note: string } {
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
      title: pick([t('Тихо и чисто.'), t('Спокойно и точно.'), t('Им уже не выжить.')], n),
      note: bent
        ? t('Белые мертвы. Если они не ответят, в углу выйдет изогнутая четвёрка.')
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
  if (!answer.reply) return t('Белые не ответили. Верный ход был другой.')
  if (captured) return t('Белые ответили и сняли камни. Верный ход был другой.')
  if (isShared) return t('Белые заняли главное место. Их лучший ход часто и ваш.')
  return t('Белые нашли ответ. Верный ход был другой.')
}
/** Ошибка, и спасать уже нечего. */
export function lostText({ problem, answer, isShared }: Missed): string {
  const { t } = i18n.now
  const { goal, worth } = problem
  if (answer.end === 'ko') {
    if (worth >= 3) return t('Дошло до ко. А здесь можно обойтись без него.')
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
