// Вариант играют сами. За соперника отвечает программа, но только по линии.
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { useEffect, useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { End } from './End.tsx'
import { Foot } from './Foot.tsx'
import { canPlay, cornerView, judge, openingOf, type Part, type Turn, turnBack, turnMoves } from './line.ts'
import styles from './corners.module.css'

/** Соперник отвечает не мгновенно, чтобы ход было видно. */
const PAUSE = 700

interface Rules {
  part: Part
  /** Сколько первых ходов ставит программа. */
  given: number
  /** За кого играет ученик: пришёл, защищает или обе стороны. */
  side: 'comer' | 'owner' | 'both'
  /** Подсказка: место на доске, слова или ничего. */
  help: 'board' | 'words' | 'none'
  turn?: Turn
  isSwapped?: boolean
}
interface RoundProps extends Rules {
  title: string
  /** Который это раз: «1 из 3». */
  count: string
  /** Что сказать, когда линия сыграна. */
  note(isClean: boolean): string
  /** Под итогом сказать, почему вариант на этом кончился. */
  hasEnd?: boolean
  /** Линия сыграна. isClean: без ошибок и подсказок. */
  onOver?(isClean: boolean): void
  onNext(isClean: boolean): void
}

/** Ход партии: где стоим, что ответили на ошибку, сколько раз ошиблись. */
function useRound({ part, given, side, help, turn = 0, isSwapped = false }: Rules) {
  const { t } = useI18n()
  const { moves } = part
  const setup = openingOf(turnMoves(part.setup, turn), isSwapped)
  const line = useMemo(
    () => turnMoves(moves.map(({ point }) => point).join(' '), turn).split(' '),
    [moves, turn],
  )
  const [at, setAt] = useState(0)
  const [isHelped, setHelped] = useState(false)
  const [reply, setReply] = useState('')
  const [slips, setSlips] = useState(0)
  const isOver = at === moves.length
  const isMine = at >= given && !isOver && (side === 'both' || (side === 'comer') === (at % 2 === 0))
  useEffect(() => {
    if (isOver || isMine) return
    const timer = setTimeout(() => setAt(at + 1), PAUSE)
    return () => clearTimeout(timer)
  }, [at, isMine, isOver])

  const before = [setup, ...line.slice(0, at)].join(' ')
  const pick = (picked: string) => {
    const p = nameOf(picked)
    if (!isMine || !canPlay(before, p)) return
    const verdict = judge(part, at, turnBack(p, turn))
    if (verdict === 'right') {
      setAt(at + 1)
      setReply('')
      return setHelped(false)
    }
    setSlips(slips + 1)
    setReply(
      verdict === 'wrong'
        ? t('{p}: в этом варианте не сюда. Попробуйте ещё.', { p })
        : t('{p}: так тоже можно, это «{name}». Но сейчас сыграйте выученный вариант.', {
            p,
            name: t(verdict.title),
          }),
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
    hint: isMine && (help !== 'none' || isHelped) ? t(moves[at]!.hint) : '',
  }
}

export function Round({ title, count, note, hasEnd, onOver, onNext, ...rules }: RoundProps) {
  const { t } = useI18n()
  const round = useRound(rules)
  const { setup, line, at, isOver, isClean, isMine, hasSpot } = round
  const { turn = 0 } = rules
  const frames = useMemo(() => framesOf(setup, line.join(' ')), [setup, line])
  const view = useMemo(() => cornerView(turn), [turn])
  const letters = useMemo(() => ({ ...(hasSpot && { [line[at]!]: '?' }) }), [hasSpot, line, at])
  // Запись о пройденном не меняется от повтора, поэтому лишний вызов безвреден.
  useEffect(() => {
    if (isOver) onOver?.(isClean)
  }, [isOver, isClean, onOver])
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={at}
        setup={setup}
        shown={view}
        letters={letters}
        label={t('Вариант, ход {k} из {n}', { k: at, n: line.length })}
        isAsked={!isOver}
        onPick={round.pick}
        aim={round.aim}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          {isOver ? (
            <>
              <NoteBox tone="ok" role="status">
                {note(isClean)}
              </NoteBox>
              {hasEnd && <End part={rules.part} />}
            </>
          ) : (
            <Now {...round} given={rules.given} spot={line[at]!} />
          )}
        </div>
        {isMine && !hasSpot && <Button onClick={round.askHelp}>{t('Подсказать')}</Button>}
      </div>
      <Foot onNext={isOver ? () => onNext(isClean) : undefined} />
    </div>
  )
}

interface NowProps extends Omit<ReturnType<typeof useRound>, 'line'> {
  given: number
  spot: string
}
/** Чей ход, подсказка и ответ на ошибку. */
function Now({ isMine, color, at, given, hint, hasSpot, spot, reply }: NowProps) {
  const { t } = useI18n()
  const mine = color === 'B' ? t('Ходят чёрные.') : t('Ходят белые.')
  const theirs = at < given ? t('Начало поставим сами.') : t('Соперник отвечает…')
  return (
    <>
      <p role="status">{isMine ? mine : theirs}</p>
      {hint && (
        <p>
          {hasSpot && <b>{spot}: </b>}
          {hint}
        </p>
      )}
      {reply && <NoteBox>{reply}</NoteBox>}
    </>
  )
}
