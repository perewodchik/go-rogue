// Что видно, когда человек пришёл на тропу: где остановится взгляд, как ложится новый камень.
import type { District, DistrictId } from '@tropa/content'
import { chime, knock } from '../../model/index.ts'
import { prefersCalm } from '../../platform/index.ts'
import { glide, nowStone, scrollFor } from './gaze.ts'

/** Помнится между посещениями: по району, который уже видели, взгляд второй раз не идёт. */
const memory: { walked: DistrictId | null; came: 'far' | 'gate' | null } = { walked: null, came: null }
/** far: пришли из другого района, gate: вернулись назад сквозь ворота. */
export const comeFrom = (way: 'far' | 'gate'): void => {
  memory.came = way
}

interface Arrival {
  district: District
  origin: string | null
  fresh: string | null
  /** Пришли с другой вкладки. */
  outside: boolean
}
/** Возвращает, как всё это остановить. */
export function arriveAt(page: HTMLElement, { district, origin, fresh, outside }: Arrival): () => void {
  const { came } = memory
  const walked = memory.walked === district.id
  Object.assign(memory, { walked: district.id, came: null })
  const scrollTo = (stone: HTMLElement) => scrollFor(page, stone, outside && prefersCalm() ? menuHeight() : 0)
  const stops: (() => void)[] = []
  const now = nowStone(page)
  const back = origin && !fresh ? stoneOf(page, origin) : null
  const gate = page.querySelector<HTMLElement>('[data-gate]')
  if (came === 'gate') page.scrollTop = page.scrollHeight
  else if (fresh && gate && district.steps.at(-1)?.id === fresh) stops.push(openGate(page, gate, fresh))
  else if (back) page.scrollTop = scrollTo(back)
  else if (now && (walked || prefersCalm() || document.hidden)) page.scrollTop = scrollTo(now)
  else if (now) stops.push(glide(page, scrollTo(now), { delay: came ? 1500 : 1000, time: 1500 }))
  if (fresh) layStone(page, fresh)
  return () => stops.forEach((stop) => stop())
}

/** При «меньше движения» с другой вкладки взгляд ниже на высоту меню: так в прототипе, находка 35. */
const menuHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))

const stoneOf = (page: HTMLElement, place: string) =>
  page.querySelector<HTMLElement>(`[data-step="${place}"], [data-branch="${place}"]`)

/** Подпись получена: взгляд идёт от босса к воротам, и они открываются на глазах. */
function openGate(page: HTMLElement, gate: HTMLElement, boss: string): () => void {
  page.scrollTop = scrollFor(page, stoneOf(page, boss)!)
  if (prefersCalm()) return () => {}
  // Фонари уже горят, занавески ещё опущены.
  gate.dataset['gate'] = 'opening'
  const stop = glide(page, page.scrollHeight - page.clientHeight, { delay: 1100, time: 1300 })
  const timer = setTimeout(() => {
    gate.dataset['gate'] = 'open'
    chime()
  }, 2300)
  return () => {
    stop()
    clearTimeout(timer)
  }
}

/** Камень падает на пройденный шаг. */
function layStone(page: HTMLElement, step: string): void {
  const stone = stoneOf(page, step)?.querySelector('button')
  if (!stone || prefersCalm()) return
  stone.animate(
    [
      { transform: 'translateY(-60px) scale(1.25)', opacity: 0 },
      { transform: 'none', opacity: 1, offset: 0.7 },
      { transform: 'scale(.94)' },
      { transform: 'none' },
    ],
    { duration: 480, easing: 'cubic-bezier(.4,0,.6,1)' },
  )
  setTimeout(() => knock(), 330)
}
