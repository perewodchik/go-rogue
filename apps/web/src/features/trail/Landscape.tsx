import type { District } from '@tropa/content'
import { useId, useMemo } from 'react'
import { drawLandscape } from './landscape/draw-landscape.ts'
import type { RoadLayout } from './layout/types.ts'
import styles from './Road.module.css'

/** Пейзаж под дорогой: готовая разметка, React в неё не заглядывает. */
export function Landscape(props: { district: District; layout: RoadLayout; height: number }) {
  const { district, layout, height } = props
  const id = useId()
  const art = useMemo(
    () => ({ __html: drawLandscape(district, layout, height, `-${id}`) }),
    [district, layout, height, id],
  )
  return <div className={styles['landscape']} dangerouslySetInnerHTML={art} />
}
