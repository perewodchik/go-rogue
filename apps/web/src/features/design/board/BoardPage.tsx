import { boardLooks, boardSample, scenes, stoneLooks, stonesSample } from '@tropa/board'
import { Switch } from '@tropa/ui'
import { useState } from 'react'
import { artUrl } from '../../../model/index.ts'
import { Section } from '../parts/Section.tsx'
import styles from './board.module.css'
import { MARKS, Stand } from './Stand.tsx'
import { type Look, Shelf } from './Shelf.tsx'

const BOARDS: Look[] = boardLooks.map((look) => ({ ...look, picture: `url(${boardSample(look)})` }))
const STONES: Look[] = stoneLooks.map((look) => ({ ...look, picture: `url(${stonesSample(look)})` }))
const SCENES: Look[] = scenes.map(({ id, name, note, sample, image, sketch }) => ({
  id,
  name: sketch ? `${name}, эскиз` : name,
  note,
  picture: sample ?? `url("${artUrl(image!)}")`,
}))

export function BoardPage() {
  const [scene, setScene] = useState('tea')
  const [board, setBoard] = useState('kaya')
  const [stones, setStones] = useState('shell')
  const [hasMarks, setMarks] = useState(true)
  const [coords, setCoords] = useState(true)
  return (
    <>
      <Section
        name="Стенд"
        about="Один стол на всё: ниже выберите сцену, доску и камни."
        side={
          <div className={styles['switches']}>
            <Switch label="Метки" on={hasMarks} onChange={setMarks} />
            <Switch label="Координаты" on={coords} onChange={setCoords} />
          </div>
        }
      >
        <div className={styles['stand']}>
          <Stand scene={scene} board={board} stones={stones} coords={coords} hasMarks={hasMarks} />
          <dl>
            {MARKS.map(({ kind, use, points }) => (
              <div key={kind}>
                <dt>
                  {kind} <span>{points}</span>
                </dt>
                <dd>{use}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
      <Section name="Сцены" about="Всё окно вокруг доски. Новая сцена это ещё одна запись в packages/board/src/scenes/scenes.ts.">
        <Shelf label="Сцена" looks={SCENES} value={scene} onChange={setScene} isWide />
      </Section>
      <Section name="Доски" about="Дерево рисует программа по кольцам и волокну, готовых картинок нет.">
        <Shelf label="Доска" looks={BOARDS} value={board} onChange={setBoard} />
      </Section>
      <Section name="Камни" about="Белые из раковины все разные: линии у каждого свои.">
        <Shelf label="Камни" looks={STONES} value={stones} onChange={setStones} />
      </Section>
    </>
  )
}
