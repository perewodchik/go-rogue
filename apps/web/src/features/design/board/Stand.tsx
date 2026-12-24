import { findScene, type Mark, type Scene } from '@tropa/board'
import { useEffect, useRef, useState } from 'react'
import { artUrl } from '../../../model/index.ts'
import { prefersCalm } from '../../../platform/index.ts'
import { usePaint } from '../theme.ts'
import styles from './board.module.css'

const BLACK = ['cc', 'gc', 'dd', 'ed', 'cf', 'ff', 'gg', 'de', 'hf']
const WHITE = ['fc', 'fd', 'ee', 'fe', 'cg', 'dg', 'eg', 'gd', 'cd']

/** Каждая метка и на камне, и на пустом пункте. */
export const MARKS: { kind: Mark['kind']; use: string; points: string }[] = [
  { kind: 'last', use: 'Последний ход', points: 'G6' },
  { kind: 'dot', use: 'Куда можно ходить, дыхания', points: 'B2, C2' },
  { kind: 'ring', use: 'О каком камне речь', points: 'D6, H8' },
  { kind: 'good', use: 'Верный ход', points: 'G3, J5' },
  { kind: 'cross', use: 'Ошибка, мёртвый камень', points: 'D3, A9' },
  { kind: 'text', use: 'Номер хода и буква варианта', points: 'C7, F7, A5, J9' },
]
const DRAWN: Mark[] = [
  { point: 'gd', kind: 'last' },
  { point: 'bh', kind: 'dot' },
  { point: 'ch', kind: 'dot' },
  { point: 'dd', kind: 'ring' },
  { point: 'hb', kind: 'ring' },
  { point: 'gg', kind: 'good' },
  { point: 'ie', kind: 'good' },
  { point: 'dg', kind: 'cross' },
  { point: 'aa', kind: 'cross' },
  { point: 'cc', kind: 'text', text: '1' },
  { point: 'fc', kind: 'text', text: '2' },
  { point: 'ae', kind: 'text', text: 'A' },
  { point: 'ia', kind: 'text', text: 'B' },
]

interface StandProps {
  scene: string
  board: string
  stones: string
  coords: boolean
  hasMarks: boolean
}

/** Настоящая сцена с настоящей доской, но без партии: позиция стоит на месте. */
export function Stand({ scene, hasMarks, ...look }: StandProps) {
  const place = useRef<HTMLDivElement>(null)
  const first = useRef(look)
  const [stage, setStage] = useState<Scene | null>(null)
  const { board, stones, coords } = look
  const [theme] = usePaint()
  useEffect(() => {
    const context = { ...first.current, light: true, image: artUrl, calm: prefersCalm }
    const stage = findScene(scene).mount(place.current!, context)
    stage.setStones(BLACK, WHITE)
    setStage(stage)
    return () => stage.destroy()
  }, [scene])
  useEffect(() => stage?.setLook({ board, stones, coords, light: true }), [stage, board, stones, coords])
  useEffect(() => stage?.marks(hasMarks ? DRAWN : []), [stage, hasMarks])
  // Метки берут главный цвет района.
  useEffect(() => stage?.redraw(), [stage, theme])
  return <div ref={place} className={styles['stage']} role="img" aria-label="Доска с образцами меток" />
}
