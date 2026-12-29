import { cx } from '@tropa/ui'
import { useI18n } from '@tropa/i18n'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import { pointName } from '../../table/index.ts'
import { mapOf, type Spot } from './map.ts'
import type { StudySession } from './session.ts'
import { isNoted, ROOT, twigAt } from './tree.ts'
import styles from './TreeView.module.css'

const STEP = 26
const x = ({ column }: { column: number }) => column * STEP + STEP / 2
const y = ({ row }: { row: number }) => row * STEP + STEP / 2

/** Линия к ходу: вдоль партии прямо, к ветке вниз и наискось. */
function lineTo(spot: Spot): string {
  const { from } = spot
  if (!from) return ''
  const turn = spot.row > from.row ? `V${y(spot) - STEP / 2}` : ''
  return `M${x(from)} ${y(from)}${turn}L${x(spot)} ${y(spot)}`
}

/** Вся карта в одну-две строки: колесо ведёт её вбок. */
function useSideways(place: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const host = place.current!
    const roll = (event: WheelEvent) => {
      if (event.deltaX || host.scrollHeight > host.clientHeight) return
      event.preventDefault()
      host.scrollLeft += event.deltaY
    }
    host.addEventListener('wheel', roll, { passive: false })
    return () => host.removeEventListener('wheel', roll)
  }, [place])
}

/** Карта ходов и веток. По ней прыгают нажатием, а с клавиатуры ходят стрелками. */
export function TreeView({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { tree, at, study } = session.use()
  const map = useMemo(() => mapOf(tree), [tree])
  const place = useRef<HTMLDivElement>(null)
  useSideways(place)
  const here = map.spots.get(at)!
  const [left, top] = [x(here), y(here)]
  useEffect(() => {
    const { current: host } = place
    host?.scrollTo({ left: left - host.clientWidth / 2, top: top - host.clientHeight / 2 })
  }, [left, top])
  const spots = [...map.spots.values()]
  const nameOf = ({ id, column }: Spot) => {
    const { move } = twigAt(tree, id)
    if (!move) return t('Начало')
    const where = move.point ? pointName(move.point, study.setup.size) : t('Пас')
    return t('Ход {k}: {where}', { k: column, where })
  }
  return (
    <div ref={place} className={styles['tree']} role="group" aria-label={t('Ходы и ветки')}>
      <svg width={map.columns * STEP} height={map.rows * STEP}>
        <path className={styles['lines']} d={spots.map(lineTo).join('')} />
        {spots.map((spot) => {
          const twig = twigAt(tree, spot.id)
          const { move } = twig
          const color = spot.id === ROOT || !move ? 'root' : move.color === 'B' ? 'black' : 'white'
          return (
            <g
              key={spot.id}
              role="button"
              aria-label={nameOf(spot)}
              aria-current={spot.id === at || undefined}
              className={cx(styles['spot'], styles[color])}
              transform={`translate(${x(spot)} ${y(spot)})`}
              onClick={() => session.goTo(spot.id)}
            >
              <title>{nameOf(spot)}</title>
              <rect x={-STEP / 2} y={-STEP / 2} width={STEP} height={STEP} />
              <circle r={color === 'root' ? 5 : 9} />
              {isNoted(twig) && <circle className={styles['noted']} r={3} />}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
