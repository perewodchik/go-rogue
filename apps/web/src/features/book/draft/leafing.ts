// Как листают стопку: верхний лист уходит влево и открывает следующий, прежний возвращается сверху.
import { useLayoutEffect, useRef } from 'react'
import { prefersCalm } from '../../../platform/index.ts'

export type Leaf = 'next' | 'back'

const AWAY = 'translate(-112%, 24px) rotate(-8deg)'
/** Пока лист летит, он выше подписей по краям. */
const ABOVE = 9
const MOTION = { duration: 420, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' } as const
/** Новую записку рисует новый экран. Он узнаёт отсюда, что лист кладут обратно наверх. */
let isReturning = false

export function useLeafing() {
  const stack = useRef<HTMLDivElement>(null)
  const part = (name: 'upper' | 'under') => stack.current?.querySelector(`[data-${name}]`)
  useLayoutEffect(() => {
    if (!isReturning) return
    isReturning = false
    const motion = part('upper')?.animate(
      [
        { transform: AWAY, zIndex: ABOVE },
        { transform: 'none', zIndex: ABOVE },
      ],
      MOTION,
    )
    // Иначе лист остался бы в своём слое и доска под прокруткой не держалась бы на месте.
    motion?.finished.then(() => motion.cancel()).catch(() => {})
  }, [])
  const isLeafing = useRef(false)
  /** Обещание готово, когда можно показывать соседнюю записку. */
  const turn = async (leaf: Leaf): Promise<void> => {
    if (prefersCalm()) return
    if (leaf === 'back') {
      isReturning = true
      return
    }
    // Второе нажатие, пока лист ещё летит, ничего не добавляет.
    if (isLeafing.current) return
    isLeafing.current = true
    const motions = [
      part('upper')?.animate(
        [
          { transform: 'none', zIndex: ABOVE },
          { transform: AWAY, zIndex: ABOVE },
        ],
        MOTION,
      ),
      part('under')?.animate([{}, { transform: 'none' }], MOTION),
    ]
    await Promise.all(motions.map((motion) => motion?.finished)).catch(() => {})
  }
  return { stack, turn }
}
