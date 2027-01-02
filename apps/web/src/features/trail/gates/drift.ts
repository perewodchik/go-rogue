// То, что пролетает мимо: листья, а на рынке флажки. Летит из проёма наружу, на обратном пути внутрь.
import type { DistrictId } from '@tropa/content'
import { placeTheme } from '../../../model/index.ts'
import styles from './flight.module.css'

const flag = (color: string) => `<path d="M-13-9H13L0 13Z" fill="${color}"/>`
const leaf = (color: string) =>
  `<path d="M-14 0Q-4-12 14 0 -4 12-14 0Z" fill="${color}"/>` +
  '<path d="M-12 0H8" stroke="#0003" stroke-width="1.6"/>'

export function drift({ x, y }: { x: number; y: number }, to: DistrictId, isBack: boolean): void {
  const { cloth, accent, 'accent-2': deep, road2 } = placeTheme(to).colors
  const tones = [cloth, accent, deep, road2]
  const box = document.createElement('div')
  box.className = styles['drift']!
  box.ariaHidden = 'true'
  document.body.append(box)
  const flights = Array.from({ length: innerWidth < 760 ? 9 : 16 }, (_, i) => {
    const bit = (to === 'market' ? flag : leaf)(tones[i % 4]!)
    box.insertAdjacentHTML(
      'beforeend',
      `<svg width="34" height="34" viewBox="-17 -17 34 34" style="left:${x - 17}px;top:${y - 17}px">${bit}</svg>`,
    )
    const way = wayOf(i)
    return box.lastElementChild!.animate(isBack ? way.reverse() : way, {
      duration: 1050,
      delay: 120 + ((i * 53) % 330),
      easing: isBack ? 'cubic-bezier(.2,.7,.4,1)' : 'cubic-bezier(.6,0,.8,.5)',
      fill: 'both',
    }).finished
  })
  void Promise.allSettled(flights).then(() => box.remove())
}

/** Из проёма за край экрана, у каждого листа своё направление. */
function wayOf(i: number): Keyframe[] {
  const angle = i * 2.4 + 0.5
  const far = Math.hypot(innerWidth, innerHeight) * 0.62 * (0.7 + ((i * 37) % 10) / 22)
  const at = (part: number, scale: number, opacity: number): Keyframe => {
    const x = Math.cos(angle) * far * part
    const y = Math.sin(angle) * far * part * 0.8 + 40 * part * part
    return {
      transform: `translate(${x}px, ${y}px) rotate(${i * 47 + part * 260}deg) scale(${scale})`,
      opacity,
    }
  }
  return [at(0.05, 0.15, 0), at(0.16, 0.4, 1), at(0.6, 1, 1), at(1, 1.7, 0)]
}
