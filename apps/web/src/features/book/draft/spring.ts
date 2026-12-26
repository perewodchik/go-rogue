/** Пружина без качки: быстро трогается, мягко ложится и подхватывает скорость руки. */
const STIFFNESS = 13

export interface Spring {
  /** Сколько осталось до места. */
  at: number
  /** За секунду. */
  speed: number
}
/** Точное решение, поэтому путь один и тот же на любой частоте экрана. */
export function nextSpring({ at, speed }: Spring, seconds: number): Spring {
  const pull = speed + STIFFNESS * at
  const fade = Math.exp(-STIFFNESS * seconds)
  return { at: (at + pull * seconds) * fade, speed: (speed - STIFFNESS * pull * seconds) * fade }
}
