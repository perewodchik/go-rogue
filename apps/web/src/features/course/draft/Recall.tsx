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

/** Чем кончился проход. Нет go: дальше идти некуда, кнопка погашена. */
interface Ending {
  label: string
  note: string
  go?: (() => void) | undefined
}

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
  next(isClean: boolean): Ending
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
    color: turnAfter(before),
    aim: (name: string) => (isMine && canPlay(before, name) ? turnAfter(before) : null),
    hint: isMine && (help !== 'none' || isHelped) ? moves[at]!.hint : '',
  }
}

function Round({ title, count, next, ...rules }: RoundProps) {
  const round = useRound(rules)
  const { setup, line, at, isOver, isMine, hasSpot, reply, hint } = round
  const { turn = 0 } = rules
  const ending = next(round.isClean)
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
        aim={round.aim}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          {isOver ? (
            <NoteBox tone="ok" role="status">
              {ending.note}
            </NoteBox>
          ) : (
            <>
              <p role="status">
                {isMine
                  ? `Ходят ${round.color === 'B' ? 'чёрные' : 'белые'}.`
                  : at
                    ? 'Соперник отвечает…'
                    : 'Первый ход поставим сами.'}
              </p>
              {hint && (
                <p>
                  {hasSpot && <b>{line[at]}: </b>}
                  {hint}
                </p>
              )}
              {reply && <NoteBox>{reply}</NoteBox>}
            </>
          )}
        </div>
        {isMine && !hasSpot && <Button onClick={round.askHelp}>Подсказать</Button>}
        {isOver && (
          <Button variant="primary" disabled={!ending.go} onClick={ending.go}>
            {ending.label}
          </Button>
        )}
      </div>
    </div>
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
        label: 'Далее',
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

/** Занятие после этого. Нет go: его ещё не написали. */
export interface Following {
  number: number
  title: string
  go?(): void
}

/** Шаг 6: весь вариант в разных углах. Проход с ошибкой или подсказкой не в счёт. */
export function Recall({ lesson, following }: { lesson: LineLesson; following: Following }) {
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
        // Пройти заново не предлагаем: кружок шага вверху никуда не делся.
        if (done === TIMES)
          return {
            label: following.go
              ? `Занятие ${following.number}: ${following.title}`
              : 'Следующее занятие скоро',
            note: `Три раза без ошибок, занятие пройдено. Дальше занятие ${following.number}, «${following.title}».`,
            go: following.go,
          }
        return {
          label: 'Следующий угол',
          note: isClean
            ? `Без ошибок. Осталось ещё ${TIMES - done}.`
            : 'Сыграно, но с подсказкой или ошибкой. Этот раз не в счёт, попробуйте в другом углу.',
          go: () => {
            setClean(done)
            setRound(round + 1)
          },
        }
      }}
    />
  )
}
