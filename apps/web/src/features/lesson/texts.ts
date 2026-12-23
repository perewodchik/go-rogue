// Слова урока: переводим целую строку, потом убираем лишнее.
import type { Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'

/** Точка в конце, если её нет. */
export function withDot(text: string): string {
  if (!text || /[.!?…。！？]⟧?$/.test(text)) return text
  return /[㐀-鿿]$/.test(text) ? `${text}。` : `${text}.`
}
/** Одна фраза в заголовке стоит без точки. */
export const withoutDot = (text: string): string =>
  /^[^.。]+[.。]⟧?$/.test(text) ? text.replace(/[.。](⟧?)$/, '$1') : text

/** Условие задачи. Чей ход, написано ниже, поэтому первое предложение не нужно. */
export function taskText(task: string): string {
  const text = i18n.now.t(task)
  return withoutDot(/^(Чёрные|Белые) ходят\. /.test(task) ? text.replace(/^(⟦?)[^.。]+[.。]\s*/, '$1') : text)
}
export const turnText = (color: Color): string =>
  color === 'B' ? i18n.now.t('Ход чёрных') : i18n.now.t('Ход белых')
export const nextText = (last: boolean): string => (last ? i18n.now.t('Готово') : i18n.now.t('Дальше'))

/** В смеси говорим, чего добиться, и молчим, каким приёмом. Порядок важен: берём первую подходящую. */
const AIMS: [RegExp, () => string][] = [
  [/не дайте сделать|[Уу]бейте|Добейте|ложным|Сузьте/, () => i18n.now.t('Не дайте чужой группе выжить')],
  [/два глаза|живой|живым|жила|Пожертвуйте/, () => i18n.now.t('Сделайте свою группу живой')],
  [/Разрежьте/, () => i18n.now.t('Не дайте чужим камням соединиться')],
  [
    /режут (бамбук|косой)|Соединитесь|Закройте (дорогу|разрез)/,
    () => i18n.now.t('Не дайте разрезать свои камни'),
  ],
  [/Поймайте|[Сс]нимите/, () => i18n.now.t('Поймайте чужие камни')],
  [/Спасите|Защитите|защитите/, () => i18n.now.t('Спасите свои камни')],
  [/атари|лестниц|сетью|Прижмите|Отдайте|Заберите|снимает/, () => i18n.now.t('Поймайте чужие камни')],
]
export const aimOf = (task: string): string | undefined => AIMS.find(([shape]) => shape.test(task))?.[1]()
