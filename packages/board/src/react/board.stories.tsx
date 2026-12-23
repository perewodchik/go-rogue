import { useEffect, useRef, useState } from 'react'
import { boardLooks } from '../looks/boards.ts'
import { stoneLooks } from '../looks/stones.ts'
import { boardSample, stonesSample } from '../matter/samples.ts'
import { scenes } from '../scenes/scenes.ts'
import type { SceneDef } from '../scenes/types.ts'
import type { BoardSettings, BoardView } from '../view/BoardView.ts'
import type { Mark } from '../view/marks.ts'
import { BoardCanvas } from './BoardCanvas.tsx'
import { MiniBoard } from './MiniBoard.tsx'
import styles from './board.stories.module.css'

export default { title: 'Доски и сцены' }

const BLACK = ['cc', 'dc', 'ec', 'gg', 'ab']
const WHITE = ['cd', 'dd', 'fc', 'hh', 'ii']
const MARKS: Mark[] = [
  { point: 'cc', kind: 'text', text: '1' },
  { point: 'aa', kind: 'text', text: 'A' },
  { point: 'dc', kind: 'dot' },
  { point: 'ba', kind: 'dot' },
  { point: 'dd', kind: 'last' },
  { point: 'ec', kind: 'ring' },
  { point: 'gg', kind: 'good' },
  { point: 'hh', kind: 'cross' },
]

function Example({ marks, ...look }: BoardSettings & { marks?: Mark[] }) {
  const [view, setView] = useState<BoardView | null>(null)
  useEffect(() => {
    view?.setStones(BLACK, WHITE)
    view?.marks(marks)
  }, [view, marks])
  return <BoardCanvas ref={setView} className={styles['board']} {...look} />
}

export const Доски = () => (
  <div className={styles['row']}>
    {boardLooks.map(({ id }, i) => (
      <Example key={id} board={id} stones={stoneLooks[i % stoneLooks.length]!.id} />
    ))}
  </div>
)
export const Метки_и_координаты = () => <Example coords marks={MARKS} />

function Stage({ scene }: { scene: SceneDef }) {
  const place = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const image = (name: string) => `art/${name}.svg`
    const stage = scene.mount(place.current!, { light: true, image })
    stage.setStones(BLACK, WHITE)
    return () => stage.destroy()
  }, [scene])
  return <div ref={place} className={styles['stage']} title={scene.name} />
}
export const Сцены = () => (
  <div className={styles['row']}>
    {scenes.map((scene) => (
      <Stage key={scene.id} scene={scene} />
    ))}
  </div>
)

export const Маленькая_доска = () => (
  <>
    <MiniBoard position={{ size: 9, black: BLACK, white: WHITE }} />
    <MiniBoard position={{ size: 19, black: ['cp', 'dq'], white: ['dp', 'cq', 'eq'] }} size={76} />
  </>
)

export const Образцы = () => (
  <div className={styles['row']}>
    {boardLooks.map((look) => (
      <img key={look.id} src={boardSample(look)} alt={look.name} />
    ))}
    {stoneLooks.map((look) => (
      <img key={look.id} src={stonesSample(look)} alt={look.name} />
    ))}
  </div>
)
