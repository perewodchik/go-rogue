import type { CSSProperties } from 'react'
import type { Point } from './layout/geometry.ts'

/** Ставит вещь в точку раскладки. Середину дороги --cx знает Land. */
export const spot = ({ x, y }: Point): CSSProperties => ({ left: `calc(var(--cx) + ${x}px)`, top: y })
