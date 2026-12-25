// Экран «Тропа». Один район это одна страница: рисунок места, дорога с шагами,
// внизу ворота в следующий район.
import { type District, type DistrictId, districts } from '@tropa/content'
import { type CSSProperties, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  currentDistrict,
  findStep,
  getSaved,
  type NextStop,
  nextStop,
  type Saved,
} from '../../model/index.ts'
import { arrive, getPlace, settle } from '../../nav/index.ts'
import { Ahead } from './Ahead.tsx'
import { arriveAt } from './arrival.ts'
import { cross } from './gates/cross.ts'
import { Gate } from './gates/Gate.tsx'
import { lookAtNow } from './gaze.ts'
import { Journey } from './Journey.tsx'
import type { Frame } from './layout/frame.ts'
import { vistaOf } from './layout/frame.ts'
import { NextStep } from './NextStep.tsx'
import { ReturnButton } from './ReturnButton.tsx'
import { Road } from './Road.tsx'
import { terrains } from './terrain.ts'
import { useFrame } from './use-frame.ts'
import { Vista } from './Vista.tsx'
import styles from './TrailScreen.module.css'

/** С чем пришли на тропу: район, прогресс, откуда вернулись, какой камень положить. */
interface Visit {
  district: District
  state: Saved
  origin: string | null
  fresh: string | null
  isReturn: boolean
}
function visitOf(asked: DistrictId | undefined): Visit {
  const state = getSaved()
  const { origin, fresh, isReturn } = getPlace()
  const back = findStep(fresh ?? '') ?? findStep(origin ?? '')
  const district = districts.find(({ id }) => id === asked) ?? back?.district ?? currentDistrict(state)
  return { district, state, origin, fresh, isReturn }
}

export function TrailScreen({ district: asked }: { district?: DistrictId }) {
  const root = useRef<HTMLDivElement>(null)
  const [visit] = useState(() => visitOf(asked))
  const { district, state } = visit
  const build = useFrame(root)
  useLayoutEffect(() => {
    const isHome = !asked && district === currentDistrict(state)
    settle({ screen: 'trail', ...(!isHome && { district: district.id }) })
    arrive()
  }, [asked, district, state])
  // Рассказ о районе меряет себя сам, поэтому дорога готова не сразу. До этого смотреть некуда.
  const [isLaid, setIsLaid] = useState(false)
  useEffect(() => {
    if (isLaid) return arriveAt(root.current!.closest('main')!, visit)
  }, [isLaid, visit])
  const [next] = useState(() => nextStop(state))
  const travel = (to: District) => {
    const page = root.current!.closest('main')!
    if (to === district) page.scrollTo({ top: 0, behavior: 'smooth' })
    else void cross(district, to)
  }
  const backToStep = () => {
    if (next!.district === district) lookAtNow(root.current!.closest('main')!)
    else travel(next!.district)
  }
  return (
    <div ref={root}>
      {build && (
        <Land
          key={build.count}
          {...{ root, district, state, next }}
          frame={build.frame}
          onTravel={travel}
          onLaid={setIsLaid}
        />
      )}
      {build && next && !build.frame.right && (
        <ReturnButton
          key={`return ${build.count}`}
          {...{ root, next }}
          here={district}
          onReturn={backToStep}
        />
      )}
    </div>
  )
}

interface LandProps {
  root: RefObject<HTMLElement | null>
  district: District
  state: Saved
  next: NextStop | undefined
  frame: Frame
  onTravel(to: District): void
  onLaid(isLaid: true): void
}
function Land({ root, district, state, next: offer, frame, onTravel, onLaid }: LandProps) {
  const [seat] = useState(() => vistaOf(frame, terrains[district.id]))
  useArtUnderMenu(root, seat.low)
  const next = districts[districts.indexOf(district) + 1]
  const Body = district.steps.length ? Road : Ahead
  return (
    <div data-land className={styles['land']} style={{ '--cx': `${frame.center}px` } as CSSProperties}>
      <Vista {...{ district, state, frame, seat, onTravel }} />
      <Body
        {...{ district, state, frame, seat }}
        gate={(layout) => (
          <>
            {next && <Gate here={district} {...{ next, state, layout, onTravel }} />}
            <Laid onLaid={onLaid} />
          </>
        )}
      />
      {frame.right > 0 && offer && <NextStep here={district} next={offer} {...{ state, onTravel }} />}
      {frame.left > 0 && <Journey here={district} state={state} onTravel={onTravel} />}
    </div>
  )
}

/** Появляется вместе с готовой дорогой. */
function Laid({ onLaid }: { onLaid(isLaid: true): void }) {
  useLayoutEffect(() => onLaid(true), [onLaid])
  return null
}

/** Пока под меню рисунок района, пелена под ним не нужна. */
function useArtUnderMenu(root: RefObject<HTMLElement | null>, height: number): void {
  useEffect(() => {
    const page = root.current!.closest('main')!
    const watch = () => document.body.toggleAttribute('data-art', page.scrollTop < height - 130)
    watch()
    page.addEventListener('scroll', watch)
    return () => {
      page.removeEventListener('scroll', watch)
      document.body.removeAttribute('data-art')
    }
  }, [root, height])
}
