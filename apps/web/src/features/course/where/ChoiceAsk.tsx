// Позиция и варианты под буквами, у каждого своя цена и причина. Дальше пускает верный ответ.
import { useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { Foot } from '../corners/Foot.tsx'
import styles from '../corners/corners.module.css'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'

export interface Choice {
  point: string
  isGood?: boolean
  /** Ответ на группу, а не на пункт: камни, на которые можно нажать. */
  stones?: string[]
  /** Что показать на доске после ответа. */
  line: string
  /** Обведённые камни после ответа. */
  signs: string[]
  verdict: string
  why: string
}
interface ChoiceAskProps {
  setup: string
  title: string
  ask: string
  choices: Choice[]
  /** Обведено, пока не ответили. */
  signs?: string[]
  count: string
  /** isClean: верно с первого раза. */
  onNext(isClean: boolean): void
}
const NO_SIGNS: string[] = []
/** Буквы идут по порядку пунктов: место в списке не выдаёт верный ответ. */
const lettersOf = (choices: Choice[]): Record<string, string> =>
  Object.fromEntries(
    choices
      .map(({ point }) => point)
      .toSorted()
      .map((point, i) => [point, 'ABCDEFG'[i]!]),
  )

export function ChoiceAsk({ setup, title, ask, choices, signs = NO_SIGNS, count, onNext }: ChoiceAskProps) {
  const { t } = useI18n()
  const [name, setName] = useState<string>()
  // Верно ли с первого раза. Нет: ещё не решили.
  const [isClean, setClean] = useState<boolean>()
  const choice = choices.find(({ point }) => point === name)
  const line = choice?.line ?? ''
  const frames = useMemo(() => framesOf(setup, line), [setup, line])
  const letters = useMemo(() => lettersOf(choices), [choices])
  const isSolved = isClean !== undefined
  const at = (point: string) => choices.find((own) => (own.stones ?? [own.point]).includes(point))
  const pick = (point: string) => {
    const next = at(point)
    if (!next || next.point === name) return
    setName(next.point)
    if (next.isGood && !isSolved) setClean(name === undefined)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={frames.length - 1}
        setup={setup}
        label={title}
        letters={letters}
        signs={choice?.signs ?? signs}
        isAsked={!isSolved}
        onPick={(point) => pick(nameOf(point))}
        aim={(point) => (letters[point] && !at(point)!.stones && point !== name ? turnAfter(setup) : null)}
        {...(choice && { verdict: choice.isGood ? 'good' : 'cross' })}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          <p>{isSolved ? t('Можно посмотреть и другие ответы: нажмите на букву.') : ask}</p>
          <div className={styles['options']} role="group" aria-label={t('Варианты ответа')}>
            {Object.entries(letters).map(([point, letter]) => (
              <button key={point} type="button" aria-pressed={point === name} onClick={() => pick(point)}>
                <b>{letter}</b> {point}
              </button>
            ))}
          </div>
          {choice && (
            <NoteBox tone={choice.isGood ? 'ok' : 'bad'} role="status">
              <b>
                {choice.point}. {choice.verdict}.
              </b>{' '}
              {choice.why}
            </NoteBox>
          )}
        </div>
      </div>
      <Foot onNext={isSolved ? () => onNext(isClean) : undefined} />
    </div>
  )
}
