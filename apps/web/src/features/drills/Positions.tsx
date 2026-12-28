import { MiniBoard } from '@tropa/board'
import { districts, findLesson, positions, route } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { isDone, lessonOfPosition, type Saved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { pictureOfPlay } from './picture.ts'
import { Row } from './Row.tsx'
import styles from './Tiles.module.css'

const placeOf = (index: number) => route.findIndex((step) => step.id === lessonOfPosition(index))

/** Позиции, которые доигрывают против соперника: открытые и одна следующая. */
export function Positions({ state }: { state: Saved }) {
  const { t } = useI18n()
  const isOpen = (index: number) => isDone(state, lessonOfPosition(index)!)
  const known = positions
    .map((_, index) => index)
    .filter((index) => placeOf(index) >= 0)
    .sort((a, b) => placeOf(a) - placeOf(b))
  const next = known.find((index) => !isOpen(index))
  const shown = known.filter((index) => isOpen(index) || index === next)
  const far = positions.length - known.length
  const d = t(districts.find(({ id }) => id === 'temple')!.name)
  const later =
    far > 0 &&
    t(
      'Ещё {n} позиция откроется в районе «{d}».|Ещё {n} позиции откроются в районе «{d}».|Ещё {n} позиций откроются в районе «{d}».',
      { n: far, d },
    )
  return (
    <Row title={t('Доиграть позицию')} about={later}>
      <ul className={styles['tiles']}>
        {shown.map((index) => (
          <PositionTile key={index} index={index} state={state} isOpen={isOpen(index)} />
        ))}
      </ul>
    </Row>
  )
}

function PositionTile({ index, state, isOpen }: { index: number; state: Saved; isOpen: boolean }) {
  const { t } = useI18n()
  const position = positions[index]!
  const lesson = findLesson(lessonOfPosition(index)!)!
  const goal = isDone(state, `pos-${index}`) ? t('Доиграна с победой') : t(position.goal)
  return (
    <li>
      <button
        type="button"
        className={styles['tile']}
        disabled={!isOpen}
        onClick={() => open({ kind: 'position', index })}
      >
        <MiniBoard position={pictureOfPlay(position)} size={68} />
        <span>
          <b>{t(position.title)}</b>
          <small>{isOpen ? goal : t('После урока «{l}»', { l: t(lesson.title) })}</small>
        </span>
      </button>
    </li>
  )
}
