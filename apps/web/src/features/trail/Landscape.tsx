import type { District } from '@tropa/content'
import { useId, useMemo } from 'react'
import { trailTheme, useIsNight } from '../../model/index.ts'
import { drawLandscape } from './landscape/draw-landscape.ts'
import type { RoadLayout } from './layout/types.ts'
import styles from './Road.module.css'

/** Пейзаж под дорогой: готовая разметка, React в неё не заглядывает. */
export function Landscape(props: { district: District; layout: RoadLayout; height: number }) {
  const { district, layout, height } = props
  const id = useId()
  const glass = trailTheme(district.id, useIsNight()).dusk
  const art = useMemo(
    () => ({ __html: drawLandscape(district, layout, { height, id: `-${id}`, glass }) }),
    [district, layout, height, id, glass],
  )
  return <div className={styles['landscape']} dangerouslySetInnerHTML={art} />
}
