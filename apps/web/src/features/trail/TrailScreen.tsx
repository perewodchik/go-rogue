// Экран «Тропа». Один район это одна страница: рисунок места, дорога с шагами,
// внизу ворота в следующий район.
import { type District, type DistrictId, districts } from '@tropa/content'
import { type CSSProperties, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { currentDistrict, currentStep, findStep, getSaved, type Saved } from '../../model/index.ts'
import { arrive, getPlace, go, settle } from '../../nav/index.ts'
import { Ahead } from './Ahead.tsx'
import { arriveAt, comeFrom } from './arrival.ts'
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
  outside: boolean
}
function visitOf(asked: DistrictId | undefined): Visit {
  const state = getSaved()
  const { origin, fresh, previous } = getPlace()
  const back = findStep(fresh ?? '') ?? findStep(origin ?? '')
  const district = districts.find(({ id }) => id === asked) ?? back?.district ?? currentDistrict(state)
  return { district, state, origin, fresh, outside: previous !== 'trail' }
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
  const isReady = !!build
  useEffect(() => {
    if (isReady) return arriveAt(root.current!.closest('main')!, visit)
  }, [isReady, visit])
  const step = currentStep(state)
  const travel = (to: District) => {
    const page = root.current!.closest('main')!
    if (to === district) page.scrollTo({ top: 0, behavior: 'smooth' })
    else {
      comeFrom('far')
      go({ screen: 'trail', district: to.id })
    }
  }
  const backToStep = () => {
    if (step!.district === district) lookAtNow(root.current!.closest('main')!)
    else travel(step!.district)
  }
  return (
    <div ref={root}>
      {build && (
        <Land key={build.count} {...{ root, district, state }} frame={build.frame} onTravel={travel} />
      )}
      {build && step && !build.frame.right && (
        <ReturnButton root={root} step={step} here={district} onReturn={backToStep} />
      )}
    </div>
  )
}

interface LandProps {
  root: RefObject<HTMLElement | null>
  district: District
  state: Saved
  frame: Frame
  onTravel(to: District): void
}
function Land({ root, district, state, frame, onTravel }: LandProps) {
  const [seat] = useState(() => vistaOf(frame, terrains[district.id]))
  useArtUnderMenu(root, seat.low)
  const Body = district.steps.length ? Road : Ahead
  return (
    <div className={styles['land']} style={{ '--cx': `${frame.center}px` } as CSSProperties}>
      <Vista {...{ district, state, frame, seat, onTravel }} />
      <Body {...{ district, state, frame, seat }} gate={() => null} />
      {frame.right > 0 && <NextStep here={district} state={state} onTravel={onTravel} />}
      {frame.left > 0 && <Journey here={district} state={state} onTravel={onTravel} />}
    </div>
  )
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
