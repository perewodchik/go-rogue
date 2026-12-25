// Заходы, похожие на проверки сайта: их лучше не считать людьми. Новые проверки не записываются,
// а верные прежние стирает сервер. Остаются те, про которые точно не сказать.
import type { Visit } from '@tropa/protocol'

/**
 * Браузер без окна называет себя сам. Поддельный iPhone выдаёт система: «iOS 17_5» говорит только Chrome,
 * который притворяется телефоном, а Safari на настоящем пишет «iPhone OS 18.1».
 * Вошедший в аккаунт мог смотреть телефонный вид и сам, поэтому второй признак только для гостей.
 */
export function isCheck({ login, info }: Visit): boolean {
  if (/Headless/.test(String(info['browser']))) return true
  return !login && /^iOS\b/.test(String(info['system']))
}
