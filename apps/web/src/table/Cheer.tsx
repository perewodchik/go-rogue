import { StoneDot } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import styles from './Cheer.module.css'

const COUNT = 26
const COLORS = ['B', 'W', 'B', 'W', 'accent'] as const
const colorOf = (i: number) => (i % 5 === 4 ? 'accent' : COLORS[i % 2]!)

/** Дуга одного камня. height: высота доски, от неё зависит размах. */
function flight(i: number, height: number): [Keyframe[], KeyframeAnimationOptions] {
  const angle = -Math.PI / 2 + (i / (COUNT - 1) - 0.5) * 1.9
  const speed = height * (0.55 + ((i * 37) % 19) / 42)
  const dx = Math.cos(angle) * speed * 0.9
  const up = Math.sin(angle) * speed
  const frames: Keyframe[] = [
    { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0, easing: 'cubic-bezier(.1,.7,.4,1)' },
    {
      transform: `translate(${dx * 0.7}px,${up}px) scale(1)`,
      opacity: 1,
      offset: 0.42,
      easing: 'cubic-bezier(.6,0,.9,.5)',
    },
    { transform: `translate(${dx}px,${height * 0.35}px) scale(1)`, opacity: 1, offset: 0.92 },
    { transform: `translate(${dx * 1.03}px,${height * 0.45}px) scale(.8)`, opacity: 0 },
  ]
  return [frames, { duration: 1500 + ((i * 53) % 420), delay: (i % 6) * 34, fill: 'both' }]
}

/** Победа: горсть камней взлетает над столом. Сцене об этом знать не нужно. */
export function Cheer() {
  const board = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState(false)
  useEffect(() => {
    const { children, clientHeight } = board.current!
    const flights = [...children].map((stone, i) => stone.animate(...flight(i, clientHeight)))
    const timer = setTimeout(() => setOver(true), 2400)
    return () => {
      clearTimeout(timer)
      flights.forEach((motion) => motion.cancel())
    }
  }, [])
  if (over) return null
  return (
    <div className={styles['cheer']} aria-hidden="true">
      <div ref={board} className={styles['board']}>
        {Array.from({ length: COUNT }, (_, i) => {
          const size = `${22 + ((i * 13) % 20)}px`
          return (
            <span key={i} className={styles['stone']} style={{ '--stone': size } as React.CSSProperties}>
              <StoneDot color={colorOf(i)} />
            </span>
          )
        })}
      </div>
    </div>
  )
}
