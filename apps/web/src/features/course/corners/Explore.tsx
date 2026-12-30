// Шаг 2: вариант по ходам. У развилки на доске стоят буквы, буква открывает ветку.
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { Foot } from './Foot.tsx'
import { type Branch, cornerView, lettersAt, type LineLesson, openingOf, type Part } from './line.ts'
import styles from './corners.module.css'

const VIEW = cornerView(0)
const firstOf = ({ moves }: Branch) => moves.split(' ')[0]!

/** Линии по очереди. В большинстве занятий она одна. */
export function Explore({ lesson: { parts }, onDone }: { lesson: LineLesson; onDone(): void }) {
  const { t } = useI18n()
  const [now, setNow] = useState(0)
  const count = parts.length > 1 ? t('{k} из {n}', { k: now + 1, n: parts.length }) : ''
  const next = now + 1 < parts.length ? () => setNow(now + 1) : onDone
  return <ExplorePart key={now} part={parts[now]!} count={count} onDone={next} />
}

interface PartProps {
  part: Part
  /** Которая это линия. Пусто: она одна. */
  count: string
  onDone(): void
}
function ExplorePart({ part, count, onDone }: PartProps) {
  const [at, setAt] = useState(0)
  const [isSeen, setSeen] = useState(false)
  const [branch, setBranch] = useState<Branch | null>(null)
  if (branch)
    return <BranchView key={branch.moves} part={part} branch={branch} onBack={() => setBranch(null)} />
  const step = (to: number) => {
    setAt(to)
    if (to === part.moves.length) setSeen(true)
  }
  // Вариант досмотрели: «Далее» остаётся, даже если вернулись на ход назад.
  const done = isSeen ? onDone : undefined
  return <Trunk {...{ part, count, at }} onStep={step} onBranch={setBranch} onDone={done} />
}

interface TrunkProps {
  part: Part
  count: string
  at: number
  onStep(at: number): void
  onBranch(branch: Branch): void
  /** Нет: вариант ещё не досмотрели. */
  onDone: (() => void) | undefined
}
function Trunk({ part, count, at, onStep, onBranch, onDone }: TrunkProps) {
  const { t } = useI18n()
  const { moves, branches } = part
  const setup = openingOf(part.setup)
  const frames = useMemo(() => framesOf(setup, moves.map(({ point }) => point).join(' ')), [setup, moves])
  const letters = useMemo(() => lettersAt(part, at), [part, at])
  const spots = useMemo(() => {
    const next = moves[at]
    return next ? { ...letters, [next.point]: '?' } : letters
  }, [letters, moves, at])
  const here = branches.filter((own) => own.at === at)
  const move = moves[at - 1]
  const before = [part.setup, ...moves.slice(0, at).map(({ point }) => point)].join(' ')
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
        label={t('Вариант, ход {k} из {n}', { k: at, n: moves.length })}
        onPick={(point) => pick(nameOf(point))}
        aim={(name) => (spots[name] ? turnAfter(before) : null)}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          {count && <p className={styles['count']}>{count}</p>}
          <div className={styles['speech']} role="status">
            <h3>
              {move ? t('Ход {k} из {n}: {p}', { k: at, n: moves.length, p: move.point }) : t('Что на доске')}
            </h3>
            <p>{t(move ? move.why : part.start)}</p>
          </div>
          {here.length > 0 && <Forks {...{ here, letters, onBranch }} />}
        </div>
        <Walk at={at} first={0} last={moves.length} onStep={onStep} />
      </div>
      <Foot onNext={onDone} />
    </div>
  )
}

interface ForksProps {
  here: Branch[]
  letters: Record<string, string>
  onBranch(branch: Branch): void
}
function Forks({ here, letters, onBranch }: ForksProps) {
  const { t } = useI18n()
  return (
    <section>
      <h4>{t('Можно и по-другому')}</h4>
      <ul className={styles['branches']}>
        {here.map((own) => (
          <li key={own.moves}>
            <button type="button" onClick={() => onBranch(own)}>
              <b>{letters[firstOf(own)]}</b> {firstOf(own)}: {t(own.title)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function BranchView({ part, branch, onBack }: { part: Part; branch: Branch; onBack(): void }) {
  const { t } = useI18n()
  const before = part.moves.slice(0, branch.at).map(({ point }) => point)
  const setup = [part.setup, ...before].join(' ')
  const frames = useMemo(() => framesOf(setup, branch.moves), [setup, branch])
  const [at, setAt] = useState(1)
  const count = frames.length - 1
  return (
    <div className={styles['row']}>
      <LessonBoard frames={frames} at={at} setup={setup} shown={VIEW} label={t(branch.title)} />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <div className={styles['speech']}>
            <h3>
              {firstOf(branch)}: {t(branch.title)}
            </h3>
            {count > 1 && <p>{t('Ходы: {m}', { m: branch.moves.split(' ').join(', ') })}</p>}
            <p>{t(branch.text)}</p>
          </div>
        </div>
        <Button variant={at === count ? 'primary' : 'secondary'} onClick={onBack}>
          {t('Вернуться к варианту')}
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
export function Walk({ at, first, last, onStep }: WalkProps) {
  const { t } = useI18n()
  return (
    <div className={styles['buttons']}>
      <Button disabled={at === first} onClick={() => onStep(at - 1)}>
        {t('Назад')}
      </Button>
      <Button variant="primary" disabled={at === last} onClick={() => onStep(at + 1)}>
        {t('Следующий ход')}
      </Button>
    </div>
  )
}
