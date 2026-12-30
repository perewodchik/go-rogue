// Шаг 2: вариант по ходам. У развилки на доске стоят буквы, буква открывает ветку.
import { Button } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { Foot } from './Foot.tsx'
import { type Branch, cornerView, lettersAt, type LineLesson, openingOf } from './line.ts'
import styles from './CornersDraft.module.css'

const VIEW = cornerView(0)
const firstOf = ({ moves }: Branch) => moves.split(' ')[0]!

export function Explore({ lesson, onDone }: { lesson: LineLesson; onDone(): void }) {
  const [at, setAt] = useState(0)
  const [isSeen, setSeen] = useState(false)
  const [branch, setBranch] = useState<Branch | null>(null)
  if (branch)
    return <BranchView key={branch.moves} lesson={lesson} branch={branch} onBack={() => setBranch(null)} />
  const step = (to: number) => {
    setAt(to)
    if (to === lesson.moves.length) setSeen(true)
  }
  // Вариант досмотрели: «Далее» остаётся, даже если вернулись на ход назад.
  return (
    <Trunk lesson={lesson} at={at} onStep={step} onBranch={setBranch} onDone={isSeen ? onDone : undefined} />
  )
}

interface TrunkProps {
  lesson: LineLesson
  at: number
  onStep(at: number): void
  onBranch(branch: Branch): void
  /** Нет: вариант ещё не досмотрели. */
  onDone: (() => void) | undefined
}
function Trunk({ lesson, at, onStep, onBranch, onDone }: TrunkProps) {
  const { moves, branches } = lesson
  const setup = openingOf(lesson.setup)
  const frames = useMemo(() => framesOf(setup, moves.map(({ point }) => point).join(' ')), [setup, moves])
  const letters = useMemo(() => lettersAt(lesson, at), [lesson, at])
  const spots = useMemo(() => {
    const next = moves[at]
    return next ? { ...letters, [next.point]: '?' } : letters
  }, [letters, moves, at])
  const here = branches.filter((own) => own.at === at)
  const move = moves[at - 1]
  const before = [lesson.setup, ...moves.slice(0, at).map(({ point }) => point)].join(' ')
  // Ход варианта можно поставить и на доске, буква открывает ветку.
  const pick = (name: string) => {
    if (name === moves[at]?.point) return onStep(at + 1)
    const found = here.find((own) => firstOf(own) === name)
    if (found) onBranch(found)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={at}
        setup={setup}
        shown={VIEW}
        letters={spots}
        label={`Вариант, ход ${at} из ${moves.length}`}
        onPick={(point) => pick(nameOf(point))}
        aim={(name) => (spots[name] ? turnAfter(before) : null)}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <div className={styles['speech']} role="status">
            <h3>{move ? `Ход ${at} из ${moves.length}: ${move.point}` : 'Что на доске'}</h3>
            <p>{move ? move.why : lesson.start}</p>
          </div>
          {here.length > 0 && (
            <section>
              <h4>Можно и по-другому</h4>
              <ul className={styles['branches']}>
                {here.map((own) => (
                  <li key={own.moves}>
                    <button type="button" onClick={() => onBranch(own)}>
                      <b>{letters[firstOf(own)]}</b> {firstOf(own)}: {own.title}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <Walk at={at} first={0} last={moves.length} onStep={onStep} />
      </div>
      <Foot onNext={onDone} />
    </div>
  )
}

function BranchView({ lesson, branch, onBack }: { lesson: LineLesson; branch: Branch; onBack(): void }) {
  const before = lesson.moves.slice(0, branch.at).map(({ point }) => point)
  const setup = [lesson.setup, ...before].join(' ')
  const frames = useMemo(() => framesOf(setup, branch.moves), [setup, branch])
  const [at, setAt] = useState(1)
  const count = frames.length - 1
  return (
    <div className={styles['row']}>
      <LessonBoard frames={frames} at={at} setup={setup} shown={VIEW} label={branch.title} />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <div className={styles['speech']}>
            <h3>
              {firstOf(branch)}: {branch.title}
            </h3>
            {count > 1 && <p>Ходы: {branch.moves.split(' ').join(', ')}</p>}
            <p>{branch.text}</p>
          </div>
        </div>
        <Button variant={at === count ? 'primary' : 'secondary'} onClick={onBack}>
          Вернуться к варианту
        </Button>
        {count > 1 && <Walk at={at} first={1} last={count} onStep={setAt} />}
      </div>
      <Foot />
    </div>
  )
}

interface WalkProps {
  at: number
  first: number
  last: number
  onStep(at: number): void
}
const Walk = ({ at, first, last, onStep }: WalkProps) => (
  <div className={styles['buttons']}>
    <Button disabled={at === first} onClick={() => onStep(at - 1)}>
      Назад
    </Button>
    <Button variant="primary" disabled={at === last} onClick={() => onStep(at + 1)}>
      Следующий ход
    </Button>
  </div>
)
