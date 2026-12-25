// Телефон потрясли: в нескольких рывках подряд рука меняет направление.
// Шаг, поворот и удар об стол не в счёт.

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

const isPhone = () => typeof DeviceMotionEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches

/**
 * Возвращает, как перестать слушать. Разрешения не просим никогда: iPhone без него движение не отдаёт,
 * и там замечание пишут по кнопке на тропе.
 */
export function onShake(call: () => void): () => void {
  if (!isPhone()) return () => {}
  const isShake = shakeWatcher()
  const feel = ({ acceleration, timeStamp }: DeviceMotionEvent) => {
    const { x, y, z } = acceleration ?? {}
    if (isShake([x ?? 0, y ?? 0, z ?? 0], timeStamp)) call()
  }
  addEventListener('devicemotion', feel)
  return () => removeEventListener('devicemotion', feel)
}
