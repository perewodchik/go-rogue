import { findTheme, type Theme, themes } from '@tropa/ui'
import type { CSSProperties, ReactNode } from 'react'
import { useIsNight } from '../../../model/index.ts'
import { usePaint } from '../theme.ts'
import styles from './Districts.module.css'

const LOW_SUN = { fill: 'color-mix(in srgb, var(--accent), var(--sky) 52%)' }
/** Небо района: где солнце и что с погодой. У нового района будет простое солнце. */
const SKIES: Record<string, ReactNode> = {
  tea: <circle cx="46" cy="122" r="20" {...LOW_SUN} />,
  market: <circle cx="160" cy="92" r="17" />,
  temple: (
    <path d="M28 96a13 13 0 0112-14 19 19 0 0136-4 14 14 0 0118 18zM128 116a10 10 0 019-11 15 15 0 0128-3 11 11 0 0114 14z" />
  ),
  port: <circle cx="152" cy="132" r="30" {...LOW_SUN} />,
  school: [
    [24, 84, 3],
    [58, 110, 2.4],
    [82, 78, 3.4],
    [112, 104, 2.6],
    [150, 82, 3],
    [178, 112, 3.4],
    [132, 124, 2.2],
    [40, 132, 2.6],
  ].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />),
  salon: (
    <g fill="var(--accent)">
      <path d="M160 74a21 21 0 1018 32 17 17 0 01-18-32z" />
      <path d="M40 88l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM96 112l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
    </g>
  ),
  hall: <circle cx="104" cy="142" r="26" {...LOW_SUN} />,
}

export function Districts() {
  const [chosen, paint] = usePaint()
  const isNight = useIsNight()
  return (
    <div className={styles['days']} role="radiogroup" aria-label="Покрасить приложение">
      {themes.map(({ id }) => findTheme(id, isNight)).map((theme) => (
        <button
          key={theme.id}
          type="button"
          role="radio"
          aria-checked={theme.id === chosen}
          data-tone={theme.dark ? 'dark' : 'light'}
          style={paints(theme)}
          onClick={() => paint(theme.id)}
        >
          <Vista id={theme.id} />
          <span>
            <b>{theme.name}</b>
            <small>{theme.when}</small>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Цвета района на одной карточке, а не на всей странице. */
const paints = ({ colors }: Theme) =>
  Object.fromEntries(Object.entries(colors).map(([name, color]) => [`--${name}`, color])) as CSSProperties

/** Пейзаж из одних только ролей: небо, холмы, дорога, полотна на перекладине, камни шагов. */
function Vista({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 200 250" aria-hidden="true">
      <path d="M0 0h200v250H0z" fill="var(--sky)" />
      <g fill="color-mix(in srgb, var(--road), white 60%)">{SKIES[id] ?? <circle cx="100" cy="96" r="18" />}</g>
      <path d="M0 146c34-22 70-20 106-6s66 10 94-12v122H0z" fill="var(--ground2)" />
      <path d="M0 178c40-18 84-14 122-4s58 4 78-6v82H0z" fill="var(--ground)" />
      <path d="M40 250c4-32 86-28 86-50 0-14-26-14-26-28h9c0 12 34 12 34 30 0 24-42 26-38 48z" {...ROAD} />
      <g fill="var(--done-top)">
        <ellipse cx="74" cy="238" rx="12" ry="8.5" />
        <ellipse cx="112" cy="218" rx="9" ry="6.4" />
      </g>
      <ellipse cx="135" cy="199" rx="7.5" ry="5.2" fill="var(--accent)" />
      <path d="M46 0h3v18h-3zM151 0h3v18h-3z" fill="var(--rope)" />
      <rect x="32" y="17" width="136" height="9" rx="4" fill="var(--wood)" />
      <rect x="32" y="22" width="136" height="4" rx="2" fill="var(--wood-dark)" />
      <Flag x={46} height={44} color="cloth" shade="cloth2" />
      <Flag x={106} height={52} color="accent" shade="accent-2" />
    </svg>
  )
}
const ROAD = { fill: 'var(--road)', stroke: 'var(--road2)', strokeWidth: 2 }

function Flag({ x, height, color, shade }: { x: number; height: number; color: string; shade: string }) {
  return (
    <>
      <rect x={x} y="17" width="48" height={height} rx="6" fill={`var(--${shade})`} />
      <rect x={x} y="14" width="48" height={height} rx="6" fill={`var(--${color})`} />
      <path d={`M${x} 20a6 6 0 016-6h36a6 6 0 016 6v5h-48z`} fill="white" opacity=".22" />
      <path
        d={`M${x + 13} 42h22`}
        stroke={`var(--${color}-ink)`}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
    </>
  )
}
