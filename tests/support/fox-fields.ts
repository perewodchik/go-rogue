// Поля сообщений Fox россыпью.
import { SERVICE } from '../../apps/server/src/fox/names.ts'
import { encode, type Fields } from '../../apps/server/src/fox/wire.ts'

/** Несколько одинаковых полей подряд. */
export const many = (field: number, list: readonly Fields[]): Buffer =>
  Buffer.concat(list.map((one) => encode({ [field]: one })))
export const join = (...parts: (Fields | Buffer)[]): Buffer =>
  Buffer.concat(parts.map((part) => (Buffer.isBuffer(part) ? part : encode(part))))

export const ME = 501
export const FOE = 777
export const SERVER = 42
export const ROOM = { 1: SERVICE.game, 2: SERVER, 3: 7, 4: 1_790_000_000 }

export const ruleOf = (size: number): Fields => ({
  1: size,
  2: 1,
  3: 0,
  4: 375,
  6: 60,
  7: 20,
  8: 3,
  9: 1,
  28: 11,
})
/** Соперник и мы. mine: наш цвет. */
export function usersOf(mine: 1 | 2): Fields[] {
  const time = { 7: 60, 8: 3, 9: 20 }
  return [
    { 1: FOE, 3: '围棋爱好者', 4: 21, 6: mine === 1 ? 2 : 1, ...time, 19: 'V777' },
    { 1: ME, 3: '小狐', 4: 20, 6: mine, ...time },
  ]
}
export const countdown = (isMine: boolean): Fields => ({ 2: 50, 3: 3, 4: 20, 5: isMine ? ME : FOE, 7: ROOM })
