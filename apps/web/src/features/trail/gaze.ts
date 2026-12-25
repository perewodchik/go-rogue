// Взгляд: куда прокрутить страницу и как туда дойти.
import { prefersCalm } from '../../platform/index.ts'

export const ease = (u: number): number => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2)

export const nowStone = (page: HTMLElement): HTMLElement | null =>
  page.querySelector<HTMLElement>('[data-now]')

/** Где остановить страницу, чтобы камень был посередине. У первого шага рисунок района остаётся на экране. */
export function scrollFor(page: HTMLElement, stone: HTMLElement): number {
  const y = stone.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop
  const isFirst = stone === page.querySelector('[data-step], [data-branch]')
  if (!isFirst) return Math.max(0, y - page.clientHeight * 0.46)
  const down = y + stone.offsetHeight + 110 - page.clientHeight
  // Камень и так виден: не сдвигаем, иначе название района уйдёт под меню.
  return down < 80 ? 0 : down
}

export function lookAtNow(page: HTMLElement): void {
  const stone = nowStone(page)
  if (stone) page.scrollTo({ top: scrollFor(page, stone), behavior: prefersCalm() ? 'auto' : 'smooth' })
}

const INTERRUPTS = ['wheel', 'pointerdown', 'keydown'] as const
/** Взгляд сам идёт по дороге. Любое действие его останавливает. */
export function glide(
  page: HTMLElement,
  to: number,
  { delay, time }: { delay: number; time: number },
): () => void {
  const from = page.scrollTop
  const start = performance.now() + delay
  let next = 0
  const step = (now: number) => {
    const u = Math.min(1, Math.max(0, (now - start) / time))
    if (u) page.scrollTop = from + (to - from) * ease(u)
    if (u < 1) next = requestAnimationFrame(step)
  }
  next = requestAnimationFrame(step)
  const stop = () => {
    cancelAnimationFrame(next)
    for (const event of INTERRUPTS) page.removeEventListener(event, stop)
  }
  for (const event of INTERRUPTS) page.addEventListener(event, stop, { passive: true })
  return stop
}
