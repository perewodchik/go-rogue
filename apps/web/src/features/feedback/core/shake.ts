// Телефон потрясли: в нескольких рывках подряд рука меняет направление.
// Шаг, поворот и удар об стол не в счёт.
import { readText, writeText } from '../../../platform/index.ts'

type Push = readonly [x: number, y: number, z: number]
/** Рывок сильнее этого, м/с² без притяжения. */
const STRONG = 13
/** Столько раз рука поменяла направление за это время, мс. */
const TURNS = 3
const WITHIN = 1000
/** Потрясли один раз, а не открыли пять. */
const REST = 1500

/** Получает рывки по одному и отвечает true, когда телефон потрясли. */
export function shakeWatcher(): (push: Push, now: number) => boolean {
  let last: Push | null = null
  let turns: number[] = []
  let quietTill = -Infinity
  return (push, now) => {
    if (now < quietTill || Math.hypot(...push) < STRONG) return false
    const isBack = last && push[0] * last[0] + push[1] * last[1] + push[2] * last[2] < 0
    last = push
    if (!isBack) return false
    turns = [...turns.filter((at) => now - at < WITHIN), now]
    if (turns.length < TURNS) return false
    last = null
    turns = []
    quietTill = now + REST
    return true
  }
}

/** На iPhone движение отдают только с разрешения, а спросить его можно только по нажатию. */
interface Asking {
  requestPermission?(): Promise<'granted' | 'denied'>
}
const asking = (): Asking =>
  typeof DeviceMotionEvent === 'undefined' ? {} : (DeviceMotionEvent as unknown as Asking)
const isPhone = () => typeof DeviceMotionEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches

const KEY = 'tropa.shake'
/** Телефон ждёт разрешения, и человек его ещё не дал. */
export const needsPermission = (): boolean =>
  isPhone() && !!asking().requestPermission && readText(KEY) !== '1'

/** Вызывать только по нажатию. */
export async function allowShake(): Promise<boolean> {
  const answer = await asking()
    .requestPermission?.()
    .catch(() => 'denied' as const)
  const isGiven = answer === 'granted'
  writeText(KEY, isGiven ? '1' : null)
  return isGiven
}

/** Возвращает, как перестать слушать. */
export function onShake(call: () => void): () => void {
  if (!isPhone()) return () => {}
  const isShake = shakeWatcher()
  const feel = ({ acceleration, timeStamp }: DeviceMotionEvent) => {
    const { x, y, z } = acceleration ?? {}
    if (isShake([x ?? 0, y ?? 0, z ?? 0], timeStamp)) call()
  }
  // Страницу открыли заново: iPhone снова ждёт нажатия, а разрешение уже есть.
  const renew = () => void allowShake()
  addEventListener('devicemotion', feel)
  if (asking().requestPermission && readText(KEY) === '1') addEventListener('click', renew, { once: true })
  return () => {
    removeEventListener('devicemotion', feel)
    removeEventListener('click', renew)
  }
}
