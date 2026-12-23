// Район, в котором уроков ещё нет: кто здесь живёт и чему учат.
// Рассказ лежит поверх пейзажа, дорога идёт рядом.
import { type District, districts, people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { type CSSProperties, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { faceOf, stagesOf } from '../../model/index.ts'
import { Landscape } from './Landscape.tsx'
import type { Frame, Vista } from './layout/frame.ts'
import { layPlain, roomForStory } from './layout/lay-plain.ts'
import { heightWithGate } from './page-height.ts'
import type { RoadProps } from './Road.tsx'
import { terrains } from './terrain.ts'
import styles from './Ahead.module.css'
import roads from './Road.module.css'

export function Ahead({ district, frame, seat, gate }: RoadProps) {
  const story = useRef<HTMLDivElement>(null)
  // Дорога подстраивается под рассказ, а его высоту знает только браузер.
  const [bottom, setBottom] = useState<number | null>(null)
  useLayoutEffect(() => setBottom(story.current!.offsetHeight), [])
  const hasGate = district !== districts.at(-1)
  const layout = useMemo(
    () =>
      bottom === null
        ? null
        : layPlain({ frame, vista: seat, terrain: terrains[district.id] }, bottom + (hasGate ? 0 : 40)),
    [bottom, district, frame, seat, hasGate],
  )
  const height = !layout ? undefined : hasGate ? heightWithGate(layout) : Math.round(bottom! + 40)
  return (
    <section className={roads['path']} style={{ height }}>
      {layout && <Landscape district={district} layout={layout} height={height!} />}
      <div ref={story} className={styles['ahead']} style={besideRoad(frame, seat)}>
        <Residents district={district} />
        <Plan district={district} />
      </div>
      {layout && gate(layout)}
    </section>
  )
}
/** На телефоне рассказ во всю ширину. */
function besideRoad(frame: Frame, seat: Vista): CSSProperties | undefined {
  if (frame.phone) return undefined
  const { left, wide, top } = roomForStory(frame, seat)
  return {
    width: Math.round(wide),
    marginLeft: Math.round(frame.center + left),
    '--top-line': `${Math.round(Math.min(top, wide))}px`,
  } as CSSProperties
}

function Residents({ district }: { district: District }) {
  const { t } = useI18n()
  return (
    <div className={styles['residents']}>
      {district.people.map((id) => (
        <figure key={id}>
          <Portrait {...faceOf(id)} className={styles['face']} />
          <figcaption>
            {t(people[id].name)}
            <small>{t(people[id].role)}</small>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
function Plan({ district }: { district: District }) {
  const { t } = useI18n()
  return (
    <>
      <h2>{t('Чему здесь учат')}</h2>
      <div className={styles['plan']}>
        {stagesOf(district)
          .flatMap(({ sections }) => sections)
          .map(({ title, lessons }) => (
            <article key={title}>
              <h3>{t(title)}</h3>
              <ul>
                {lessons.map((lesson) => (
                  <li key={lesson.id}>{t(lesson.title)}</li>
                ))}
              </ul>
            </article>
          ))}
      </div>
    </>
  )
}
