// Дорога района: пейзаж, вывески, шаги, ветки, карточка под нажатым камнем.
import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { type CSSProperties, type ReactNode, useMemo, useState } from 'react'
import { nextStop, placeTheme, type Saved, useIsNight } from '../../model/index.ts'
import { useEscape } from '../../nav/index.ts'
import { BranchCard } from './BranchCard.tsx'
import { BranchStones } from './BranchStones.tsx'
import { browserRuler } from './browser-ruler.ts'
import { ChapterBadge } from './ChapterBadge.tsx'
import { Landscape } from './Landscape.tsx'
import type { Frame, Vista } from './layout/frame.ts'
import { layRoad } from './layout/lay-road.ts'
import type { RoadLayout } from './layout/types.ts'
import { heightWithGate } from './page-height.ts'
import { RoadStepCard } from './RoadStepCard.tsx'
import { spot } from './spot.ts'
import { StepStone } from './StepStone.tsx'
import { stopsOf } from './stops.ts'
import { terrains } from './terrain.ts'
import styles from './Road.module.css'

export interface RoadProps {
  district: District
  state: Saved
  frame: Frame
  seat: Vista
  /** Ворота в следующий район. */
  gate(layout: RoadLayout): ReactNode
}
/** Какая карточка открыта. */
interface OpenCard {
  stop: string
  index?: number
}

const OWN = ['accent', 'accent-2', 'accent-ink', 'cloth', 'cloth2', 'cloth-ink'] as const
/** Цвета самого места: выбранная в мастерской схема красит меню и карточки, а не камни и вывески. */
function ownPaint({ id }: District, isNight: boolean): CSSProperties {
  const { colors } = placeTheme(id, isNight)
  return Object.fromEntries(OWN.map((name) => [`--own-${name}`, colors[name]]))
}

export function Road({ district, state, frame, seat, gate }: RoadProps) {
  const i18n = useI18n()
  const layout = useMemo(
    () =>
      layRoad(
        stopsOf(state, district, i18n),
        { frame, vista: seat, terrain: terrains[district.id] },
        browserRuler(),
      ),
    [state, district, i18n, frame, seat],
  )
  const [card, setCard] = useState<OpenCard | null>(null)
  useEscape(card ? () => setCard(null) : null)
  const toggle = (stop: string, index?: number) =>
    setCard(
      card?.stop === stop && card.index === index ? null : { stop, ...(index !== undefined && { index }) },
    )
  const height = heightWithGate(layout)
  const next = nextStop(state)
  const isNight = useIsNight()
  return (
    <section
      className={styles['path']}
      style={{ ...ownPaint(district, isNight), height }}
      onClick={(event) => {
        if (!(event.target as Element).closest('button, [role=dialog]')) setCard(null)
      }}
    >
      <Landscape district={district} layout={layout} height={height} />
      {layout.signs.map((sign) => (
        <div key={sign.title} className={styles['sign']} style={{ ...spot(sign), width: Math.round(sign.w) }}>
          {sign.title}
        </div>
      ))}
      {layout.stops.map((stop) => (
        <StepStone
          key={stop.id}
          stop={stop}
          state={state}
          isNext={next?.kind === 'step' && next.step.id === stop.id}
          onOpen={() => toggle(stop.id)}
        />
      ))}
      {layout.branches.map((placed) => (
        <BranchStones
          key={placed.branch.at}
          placed={placed}
          state={state}
          r={layout.sizes.branch}
          next={next?.kind === 'branch' ? next.stop : null}
          onOpen={(index) => toggle(placed.branch.at, index)}
        />
      ))}
      {gate(layout)}
      <ChapterBadge here={district} state={state} layout={layout} />
      {card && <CardOf card={card} layout={layout} state={state} />}
    </section>
  )
}

function CardOf({ card, layout, state }: { card: OpenCard; layout: RoadLayout; state: Saved }) {
  const { frame, sizes } = layout
  const key = `${card.stop} ${card.index}`
  if (card.index === undefined) {
    const stop = layout.stops.find(({ id }) => id === card.stop)!
    return <RoadStepCard key={key} stop={stop} state={state} frame={frame} />
  }
  const placed = layout.branches.find(({ branch }) => branch.at === card.stop)!
  return (
    <BranchCard key={key} placed={placed} index={card.index} r={sizes.branch} state={state} frame={frame} />
  )
}
