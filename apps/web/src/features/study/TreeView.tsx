import { cx } from '@tropa/ui'
import { useI18n } from '@tropa/i18n'
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { pointName } from '../../table/index.ts'
import { type Cell, fold, type Folded, mapOf } from './map.ts'
import type { StudySession } from './session.ts'
import { isNoted, ROOT, twigAt } from './tree.ts'
import styles from './TreeView.module.css'
import { usePan } from './use-pan.ts'

/** Поле слева: здесь начало партии и номера строк. */
const GUTTER = 30
const PAD = 8
/** Клетка не мельче: в неё попадают пальцем и мышью. */
const LEAST = 26
const MOST = 34

/** Ширина места под карту, без полей. */
function useWidth(place: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const host = place.current!
    const look = () => setWidth(host.clientWidth - PAD * 2)
    look()
    const watcher = new ResizeObserver(look)
    watcher.observe(host)
    return () => watcher.disconnect()
  }, [place])
  return width
}

interface Grid {
  cells: Folded['cells']
  step: number
}
const xOf = ({ x }: Cell, step: number) => (x < 0 ? GUTTER / 2 : GUTTER + (x + 0.5) * step)
const yOf = ({ y }: Cell, step: number) => (y + 0.5) * step

/** Линия к ходу: вдоль партии прямо, к ветке вниз и наискось. На новой строке её начало у полей. */
function lineTo(cell: Cell, { cells, step }: Grid): string {
  const from = cell.spot.from && cells.get(cell.spot.from.id)!
  if (!from) return ''
  const [x, y, left, top] = [xOf(cell, step), yOf(cell, step), xOf(from, step), yOf(from, step)]
  if (from.x >= cell.x) return `M${left} ${top}h${step / 2}M${x - step / 2} ${y}H${x}`
  return `M${left} ${top}${y > top ? `V${y - step / 2}` : ''}L${x} ${y}`
}

/** Карта ходов и веток. По ней прыгают нажатием, а с клавиатуры ходят стрелками. */
export function TreeView({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { tree, at } = session.use()
  const map = useMemo(() => mapOf(tree), [tree])
  const place = useRef<HTMLDivElement>(null)
  usePan(place)
  const free = useWidth(place) - GUTTER
  const across = free >= LEAST * 20 ? 20 : 10
  const step = Math.max(LEAST, Math.min(MOST, free / across))
  const { cells, lines, height } = useMemo(() => fold(map, across), [map, across])
  const top = yOf(cells.get(at)!, step)
  useEffect(() => {
    const { current: host } = place
    host?.scrollTo({ top: top - host.clientHeight / 2 })
  }, [top])
  const all = [...cells.values()]
  return (
    <div ref={place} className={styles['tree']} role="group" aria-label={t('Ходы и ветки')}>
      <svg width={GUTTER + across * step} height={height * step}>
        <path className={styles['lines']} d={all.map((cell) => lineTo(cell, { cells, step })).join('')} />
        {lines.slice(1).map(({ first, y }) => (
          <text key={first} className={styles['number']} x={GUTTER - 8} y={(y + 0.5) * step}>
            {first}
          </text>
        ))}
        {all.map((cell) => (
          <Move key={cell.spot.id} session={session} cell={cell} step={step} />
        ))}
      </svg>
    </div>
  )
}

function Move({ session, cell, step }: { session: StudySession; cell: Cell; step: number }) {
  const { t } = useI18n()
  const { tree, at, study } = session.use()
  const { id, column } = cell.spot
  const twig = twigAt(tree, id)
  const { move } = twig
  const color = id === ROOT || !move ? 'root' : move.color === 'B' ? 'black' : 'white'
  const where = move?.point ? pointName(move.point, study.setup.size) : t('Пас')
  const name = move ? t('Ход {k}: {where}', { k: column, where }) : t('Начало')
  return (
    <g
      role="button"
      aria-label={name}
      aria-current={id === at || undefined}
      className={cx(styles['spot'], styles[color])}
      transform={`translate(${xOf(cell, step)} ${yOf(cell, step)})`}
      onClick={() => session.goTo(id)}
    >
      <title>{name}</title>
      <rect x={-step / 2} y={-step / 2} width={step} height={step} />
      <circle r={color === 'root' ? 5 : step * 0.36} />
      {isNoted(twig) && <circle className={styles['noted']} r={3} />}
    </g>
  )
}
