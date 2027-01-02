// Ворота: черепичная крыша на двух столбах.
// В проёме виден следующий район, у закрытых ворот его прикрывает ткань.
import type { District } from '@tropa/content'
import { findTheme } from '@tropa/ui'
import { type CSSProperties, useId } from 'react'
import { artUrl, placeTheme } from '../../../model/index.ts'
import { bush } from '../landscape/drawings/greenery.ts'
import { lantern } from '../landscape/drawings/things.ts'
import { looks } from '../landscape/looks.ts'
import type { GatePlace } from '../layout/types.ts'
import { terrains } from '../terrain.ts'
import styles from './Gate.module.css'

/** Высота рисунка в проёме. Сам проём 186 на 187. */
export const PICTURE = 204
export const DOOR = 186

/** Где лежит рисунок ворот. */
export const archPlace = ({ x, y, scale }: GatePlace): CSSProperties => ({
  left: `calc(var(--cx) + ${Math.round(x - 170 * scale)}px)`,
  top: Math.round(y - 256 * scale),
  width: 340 * scale,
  height: 290 * scale,
})

export function Arch({ here, next }: { here: District; next: District }) {
  const door = useId()
  const foot = { __html: looks[here.id].foot?.() ?? bush(112, 3) }
  const { dusk } = placeTheme(next.id)
  const frame = placeTheme(here.id).dusk ? styles['dim'] : undefined
  const lamp = { __html: lantern('var(--lamp)', 'var(--lamp2)') }
  return (
    <svg className={styles['arch']} viewBox="-170 -70 340 290" aria-hidden="true">
      <ellipse cx="6" cy="187" rx="142" ry="13" fill="#16323A" opacity=".13" />
      <clipPath id={door}>
        <rect x="-93" y="0" width={DOOR} height="187" />
      </clipPath>
      <g clipPath={`url(#${door})`}>
        <Beyond next={next} />
        {dusk && <rect className={styles['dusk']} x="-93" y="0" width={DOOR} height="187" fill={dusk} />}
      </g>
      <rect data-door x="-93" y="57" width={DOOR} height="130" fill="none" />
      <Cloth next={next} />
      <g className={frame}>
        <Frame />
      </g>
      <g className={styles['lamps']}>
        <g transform="translate(-136 58) scale(.86)" dangerouslySetInnerHTML={lamp} />
        <g transform="translate(136 58) scale(.86)" dangerouslySetInnerHTML={lamp} />
      </g>
      <g className={frame}>
        <g transform="translate(-140 194) scale(.8)" dangerouslySetInnerHTML={foot} />
        <g transform="translate(142 196) scale(.72)" dangerouslySetInnerHTML={foot} />
      </g>
    </svg>
  )
}

/** Следующий район в проёме. */
function Beyond({ next }: { next: District }) {
  return (
    <>
      <rect x="-93" y="0" width={DOOR} height="187" fill={findTheme(next.id).colors.sky} />
      <image
        href={artUrl(next.picture)}
        x={(-PICTURE * 8) / 9}
        y={187 - terrains[next.id].cut * PICTURE}
        width={(PICTURE * 16) / 9}
        height={PICTURE}
        preserveAspectRatio="none"
      />
    </>
  )
}
function Cloth({ next }: { next: District }) {
  const { cloth, cloth2 } = placeTheme(next.id).colors
  return [0, 1, 2, 3].map((i) => (
    <path
      key={i}
      className={styles['flap']}
      style={{ '--i': i } as CSSProperties}
      fill={i % 2 ? cloth2 : cloth}
      d={`M${-91 + i * 46} 0h44v52q0 5-5 5h-34q-5 0-5-5z`}
    />
  ))
}
/** Столбы, перекладина и крыша. */
const Frame = () => (
  <>
    <path d="M-113-14h20v202h-20zM93-14h20v202H93z" fill="#A9714E" />
    <path d="M-100-14h7v202h-7zM106-14h7v202h-7z" fill="#7E5240" />
    <path d="M-119 176h32v14h-32zM87 176h32v14H87z" fill="#8E8F86" />
    <path d="M-126-12H126V2H-126z" fill="#8F694D" />
    <path d="M-150-38Q0-58 150-38l8 22Q0-34-158-16z" fill="#445E8E" />
    <path d="M-158-16Q0-34 158-16v8Q0-26-158-8z" fill="#2E426E" />
    <path d="M-26-50h52v9h-52z" fill="#2E426E" />
  </>
)
