// Позиция и варианты под буквами, у каждого своя цена и причина. Дальше пускает верный ответ.
// После ошибки остальные ходы закрыты, пока её не прочли и не нажали «Попробовать ещё раз».
import { useI18n } from '@tropa/i18n'
import { Icon, NoteBox } from '@tropa/ui'
import { type ReactNode, useMemo, useRef, useState } from 'react'
import { Foot } from '../corners/Foot.tsx'
import styles from '../corners/corners.module.css'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOn, turnAfter } from '../positions.ts'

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
  /** Сколько линий на доске. Нет: 19. */
  size?: number
  setup: string
  title: string
  ask: string
  choices: Choice[]
  /** Обведено, пока не ответили. */
  signs?: string[]
  count: ReactNode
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

/** Что выбрано. Ошибка закрывает остальные ходы до retry, после верного ответа смотрят любые. */
function useChoice(choices: Choice[]) {
  const [name, setName] = useState<string>()
  // Верно ли с первого раза. Нет: ещё не решили.
  const [isClean, setClean] = useState<boolean>()
  const [hasMissed, setMissed] = useState(false)
  const choice = choices.find(({ point }) => point === name)
  const isSolved = isClean !== undefined
  const isShut = !!choice && !isSolved
  const at = (point: string) => choices.find((own) => (own.stones ?? [own.point]).includes(point))
  const pick = (point: string) => {
    const next = at(point)
    if (!next || next === choice || isShut) return
    setName(next.point)
    if (isSolved) return
    if (next.isGood) setClean(!hasMissed)
    else setMissed(true)
  }
  /** Можно ли поставить сюда камень: на группы только нажимают. */
  const canAim = (point: string) =>
    point !== name && !isShut && at(point)?.point === point && !at(point)?.stones
  return { choice, isClean, isShut, pick, canAim, retry: () => setName(undefined) }
}

interface OptionsProps extends Pick<ReturnType<typeof useChoice>, 'choice' | 'isShut' | 'pick' | 'retry'> {
  letters: Record<string, string>
}
function Options({ letters, choice, isShut, pick, retry }: OptionsProps) {
  const { t } = useI18n()
  const group = useRef<HTMLDivElement>(null)
  const again = () => {
    retry()
    // Кнопка исчезает: с клавиатуры выбирают дальше с первой буквы.
    group.current?.querySelector('button')?.focus({ preventScroll: true })
  }
  return (
    <div ref={group} className={styles['options']} role="group" aria-label={t('Варианты ответа')}>
      {Object.entries(letters).map(([point, letter]) => (
        <button
          key={point}
          type="button"
          aria-pressed={point === choice?.point}
          aria-disabled={isShut}
          onClick={() => pick(point)}
        >
          <b>{letter}</b> {point}
        </button>
      ))}
      {isShut && (
        <button
          type="button"
          className={styles['retry']}
          title={t('Попробовать ещё раз')}
          aria-label={t('Попробовать ещё раз')}
          onClick={again}
        >
          <Icon name="replay" />
        </button>
      )}
    </div>
  )
}

export function ChoiceAsk({
  size = 19,
  setup,
  title,
  ask,
  choices,
  signs = NO_SIGNS,
  count,
  onNext,
}: ChoiceAskProps) {
  const { t } = useI18n()
  const { choice, isClean, isShut, pick, canAim, retry } = useChoice(choices)
  const line = choice?.line ?? ''
  const frames = useMemo(() => framesOf(setup, line, size), [setup, line, size])
  const letters = useMemo(() => lettersOf(choices), [choices])
  const isSolved = isClean !== undefined
  return (
    <div className={styles['row']}>
      <LessonBoard
        size={size}
        frames={frames}
        at={frames.length - 1}
        setup={setup}
        label={title}
        letters={letters}
        signs={choice?.signs ?? signs}
        isAsked={!isSolved}
        onPick={(point) => pick(nameOn(size, point))}
        aim={(point) => (canAim(point) ? turnAfter(setup) : null)}
        {...(choice && { verdict: choice.isGood ? 'good' : 'cross' })}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          {typeof count === 'string' ? <p className={styles['count']}>{count}</p> : count}
          <h3>{title}</h3>
          <p>{isSolved ? t('Можно посмотреть и другие ответы: нажмите на букву.') : ask}</p>
          <Options {...{ letters, choice, isShut, pick, retry }} />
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
