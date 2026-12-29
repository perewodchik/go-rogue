// Шаги 3 и 6: вариант играют сами. За соперника отвечает программа, но только по линии.
import { Button, NoteBox } from '@tropa/ui'
import { useEffect, useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import {
  canPlay,
  cornerView,
  judge,
  type LineLesson,
  openingOf,
  type Turn,
  turnBack,
  turnMoves,
} from './line.ts'
import styles from './CornersDraft.module.css'

/** Соперник отвечает не мгновенно, чтобы ход было видно. */
const PAUSE = 700
type Help = 'board' | 'words' | 'none'

interface RoundProps {
  lesson: LineLesson
  title: string
  /** Который это раз: «1 из 3». */
  count: string
  /** За кого играет ученик: пришёл, защищает или обе стороны. */
  side: 'comer' | 'owner' | 'both'
  help: Help
  turn?: Turn
  isSwapped?: boolean
  next(isClean: boolean): { label: string; note: string; go(): void }
}

/** Ход партии: где стоим, что ответили на ошибку, сколько раз ошиблись. */
function useRound({
  lesson,
  side,
  help,
  turn = 0,
  isSwapped = false,
}: Omit<RoundProps, 'title' | 'count' | 'next'>) {
  const { moves } = lesson
  const setup = openingOf(turnMoves(lesson.setup, turn), isSwapped)
  const line = useMemo(
    () => turnMoves(moves.map(({ point }) => point).join(' '), turn).split(' '),
    [moves, turn],
  )
  const [at, setAt] = useState(0)
  const [isHelped, setHelped] = useState(false)
  const [reply, setReply] = useState('')
  const [slips, setSlips] = useState(0)
  const isOver = at === moves.length
  // Первый ход ставим сами: к пустому углу подходят с двух сторон, и обе верны.
  const isMine = at > 0 && !isOver && (side === 'both' || (side === 'comer') === (at % 2 === 0))
  useEffect(() => {
    if (isOver || isMine) return
    const timer = setTimeout(() => setAt(at + 1), PAUSE)
    return () => clearTimeout(timer)
  }, [at, isMine, isOver])

  const before = [setup, ...line.slice(0, at)].join(' ')
  const pick = (picked: string) => {
    const name = nameOf(picked)
    if (!isMine || !canPlay(before, name)) return
    const verdict = judge(lesson, at, turnBack(name, turn))
    if (verdict === 'right') {
      setAt(at + 1)
      setReply('')
      return setHelped(false)
    }
    setSlips(slips + 1)
    setReply(
      verdict === 'wrong'
        ? `${name}: в этом варианте не сюда. Попробуйте ещё.`
        : `${name}: так тоже можно, это «${verdict.title}». Но сейчас сыграйте выученный вариант.`,
    )
  }
  const askHelp = () => {
    setHelped(true)
    setSlips(slips + 1)
  }
  const hasSpot = isMine && (help === 'board' || isHelped)
  return {
    ...{ setup, line, at, pick, askHelp, reply, isOver, isMine, hasSpot },
    isClean: slips === 0,
    color: turnAfter(before) === 'B' ? 'чёрные' : 'белые',
    hint: isMine && (help !== 'none' || isHelped) ? moves[at]!.hint : '',
  }
}

function Round({ title, count, next, ...rules }: RoundProps) {
  const round = useRound(rules)
  const { setup, line, at, isOver, isMine, hasSpot, reply, hint } = round
  const { turn = 0 } = rules
  const frames = useMemo(() => framesOf(setup, line.join(' ')), [setup, line])
  const view = useMemo(() => cornerView(turn), [turn])
  const letters = useMemo(() => ({ ...(hasSpot && { [line[at]!]: '?' }) }), [hasSpot, line, at])
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={at}
        setup={setup}
        shown={view}
        letters={letters}
        label={`${title}. Ход ${at} из ${line.length}`}
        isAsked={!isOver}
        onPick={round.pick}
      />
      <div className={styles['side']}>
        <p className={styles['count']}>{count}</p>
        <h3>{title}</h3>
        {isOver ? (
          <Outcome {...next(round.isClean)} />
        ) : (
          <>
            <p role="status">
              {isMine ? `Ходят ${round.color}.` : at ? 'Соперник отвечает…' : 'Первый ход поставим сами.'}
            </p>
            {hint && (
              <p>
                {hasSpot && <b>{line[at]}: </b>}
                {hint}
              </p>
            )}
            {reply && <NoteBox>{reply}</NoteBox>}
            {isMine && !hasSpot && <Button onClick={round.askHelp}>Подсказать</Button>}
          </>
        )}
      </div>
    </div>
  )
}

function Outcome({ label, note, go }: { label: string; note: string; go(): void }) {
  return (
    <>
      <NoteBox tone="ok" role="status">
        {note}
      </NoteBox>
      <Button variant="primary" onClick={go}>
        {label}
      </Button>
    </>
  )
}

const ROUNDS = [
  { title: 'Вы защищаете угол. Место хода отмечено', side: 'owner', help: 'board' },
  { title: 'Теперь вы пришли в чужой угол. Подсказка словами', side: 'comer', help: 'words' },
  { title: 'За обе стороны, без подсказок', side: 'both', help: 'none' },
] as const

/** Шаг 3: три прохода, подсказок всё меньше. */
export function Guided({ lesson, onDone }: { lesson: LineLesson; onDone(): void }) {
  const [at, setAt] = useState(0)
  const isLast = at + 1 === ROUNDS.length
  return (
    <Round
      key={at}
      lesson={lesson}
      {...ROUNDS[at]!}
      count={`${at + 1} из ${ROUNDS.length}`}
      next={() => ({
        label: isLast ? 'Далее' : 'Сыграть ещё раз',
        note: isLast
          ? 'Весь вариант сыгран. Дальше соперник начнёт ошибаться.'
          : 'Готово. Ещё раз, но подсказок меньше.',
        go: isLast ? onDone : () => setAt(at + 1),
      })}
    />
  )
}

/** Углы по очереди. Каждая попытка в новом месте, чтобы запоминалась форма, а не буквы на краю. */
const TURNS: readonly Turn[] = [3, 5, 2, 4, 1, 6, 7]

/** Столько раз вариант играют без ошибок и подсказок, чтобы занятие засчиталось. */
const TIMES = 3

/** Шаг 6: весь вариант в разных углах. Проход с ошибкой или подсказкой не в счёт. */
export function Recall({ lesson }: { lesson: LineLesson }) {
  const [round, setRound] = useState(0)
  const [clean, setClean] = useState(0)
  return (
    <Round
      key={round}
      lesson={lesson}
      title="Сыграйте вариант за обе стороны"
      count={`${Math.min(clean + 1, TIMES)} из ${TIMES}`}
      side="both"
      help="none"
      turn={TURNS[round % TURNS.length]!}
      isSwapped={round % 2 === 0}
      next={(isClean) => {
        const done = clean + Number(isClean)
        const isEnough = done === TIMES
        return {
          label: isEnough ? 'Пройти ещё раз' : 'Следующий угол',
          note: isEnough
            ? 'Три раза без ошибок, занятие пройдено. В готовом курсе вариант вернётся завтра, потом через 3 и через 7 дней.'
            : isClean
              ? `Без ошибок. Осталось ещё ${TIMES - done}.`
              : 'Сыграно, но с подсказкой или ошибкой. Этот раз не в счёт, попробуйте в другом углу.',
          go: () => {
            setClean(isEnough ? 0 : done)
            setRound(round + 1)
          },
        }
      }}
    />
  )
}
