// Рисунок занятия: доска, подпись и ходы, которые можно показать.
import { beyond, type BoardView, type Mark, type View, wholeBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName } from '@tropa/ui'
import type { Color } from '@tropa/go'
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { PlainBoard, type Study, StudyButton, studyOf, useIsPhone } from '../../table/index.ts'
import styles from './course.module.css'
import type { Figure } from './lessons/index.ts'
import { type Frame, framesOf, lastPoint, nameOn, pointOn, turnAfter } from './positions.ts'

/** Столько ход стоит на доске, пока не появится следующий. */
const PAUSE = 1100
/** Обычное коми на большой доске. */
const COURSE_KOMI = 6.5
const SIZE = 19
const NO_SIGNS: readonly string[] = []

export function FigureBoard({ figure }: { figure: Figure }) {
  const { t } = useI18n()
  const { setup, line, letters } = figure
  const caption = t(figure.caption)
  const frames = useMemo(() => framesOf(setup, line), [setup, line])
  const [at, setAt] = useState(0)
  const [isRunning, setRunning] = useState(false)
  const count = frames.length - 1
  useEffect(() => {
    if (!isRunning) return
    const timer = setTimeout(
      () => {
        setAt(at + 1)
        if (at + 1 >= count) setRunning(false)
      },
      at ? PAUSE : PAUSE / 3,
    )
    return () => clearTimeout(timer)
  }, [isRunning, at, count])
  const go = (to: number) => {
    setRunning(false)
    setAt(to)
  }
  const toggle = () => {
    if (at >= count) setAt(0)
    setRunning(!isRunning)
  }
  const step = (name: IconName, label: string, disabled: boolean, to: number) => (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={() => go(to)}>
      <Icon name={name} />
    </button>
  )
  const [icon, label] = playLook(isRunning, at >= count)
  return (
    <figure className={styles['figure']}>
      <LessonBoard frames={frames} at={at} setup={setup} label={caption} {...(letters && { letters })} />
      <figcaption>{caption}</figcaption>
      {count > 0 && (
        <div className={styles['player']} role="group" aria-label={t('Ходы на доске')}>
          {step('stepBack', t('Ход назад'), !at, at - 1)}
          <button type="button" className={styles['run']} onClick={toggle}>
            <Icon name={icon} />
            {t(label)}
          </button>
          {step('stepForward', t('Ход вперёд'), at >= count, at + 1)}
          <span>{t('{k} из {n}', { k: at, n: count })}</span>
        </div>
      )}
    </figure>
  )
}

const playLook = (isRunning: boolean, isOver: boolean): [IconName, string] =>
  isRunning ? ['pause', 'Пауза'] : isOver ? ['replay', 'Ещё раз'] : ['play', 'Показать']

interface LessonBoardProps {
  /** Сколько линий на доске. Нет: 19. */
  size?: number
  frames: Frame[]
  at: number
  setup: string
  label: string
  letters?: Readonly<Record<string, string>>
  /** Камни, о которых речь: пока стоят, на них знак. */
  signs?: readonly string[]
  /** Ответ ещё не дан: лучшие ходы в разборе закрыты. */
  isAsked?: boolean
  /** Метка на первом показанном ходе вместо номера. */
  verdict?: 'good' | 'cross' | 'last'
  /** Какую часть доски показать. Нет: всю. */
  shown?: View
  onPick?(point: string): void
  /** Каким цветом сюда можно сходить. Нет: нельзя, и камень под курсором не покажется. */
  aim?(name: string): Color | null
}

/** Полупрозрачный камень под мышкой там, куда можно нажать. Пальцу он не нужен. */
function useAim(view: BoardView | null, aim: LessonBoardProps['aim'], size: number) {
  const [canPress, setCanPress] = useState(false)
  const leave = () => {
    view?.ghost(null)
    setCanPress(false)
  }
  const move = ({ pointerType, target, currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) => {
    if (pointerType !== 'mouse') return
    // Кнопка анализа лежит на доске, но доской не считается.
    const isButton = target !== currentTarget && (target as Element).closest('button')
    const point = isButton ? null : view?.pick(clientX, clientY)
    const color = (point && aim?.(nameOn(size, point))) || null
    view?.ghost(color && point ? point : null, color ?? 'B')
    setCanPress(!!color)
  }
  return { canPress, leave, move }
}

function studied({ size = SIZE, frames, at, setup, label, letters, isAsked }: LessonBoardProps): Study {
  const [{ black, white }, ...played] = frames as [Frame, ...Frame[]]
  const free = Object.entries(letters ?? {})
  return studyOf({
    ...{ title: label, setup: { size, black, white }, at, komi: COURSE_KOMI },
    moves: played.flatMap(({ move }) => move ?? []),
    turn: turnAfter(setup),
    marks: free.map(([name, text]) => ({ point: pointOn(size, name), kind: 'text', text })),
    ...(isAsked ? { help: 'count', until: 'answer' } : { help: 'full' }),
  })
}

/** Метки на показанном ходе: номера сыгранного, буквы вариантов и последний камень до начала. */
function marksOf(
  {
    frames,
    at,
    setup,
    letters,
    signs = [],
    verdict,
  }: Pick<LessonBoardProps, 'frames' | 'at' | 'setup' | 'signs'> & {
    letters: LessonBoardProps['letters'] | undefined
    verdict: LessonBoardProps['verdict'] | undefined
  },
  part: View,
): Mark[] {
  const { black, white } = frames[at]!
  const { size } = part
  const before = lastPoint(setup, size)
  const stones = new Set([...black, ...white])
  const played = frames.slice(1, at + 1).flatMap(({ move }) => move ?? [])
  const free = Object.entries(letters ?? {}).map(([name, text]): Mark => ({
    point: pointOn(size, name),
    kind: 'text',
    text,
  }))
  return [
    // Камни за краем картинки: без них не видно, в какую сторону строиться.
    ...beyond(part, black, white).map((own): Mark => ({ ...own, kind: 'beyond' })),
    ...(before ? [{ point: before, kind: 'dot' } as const] : []),
    ...played.map(({ point }, i): Mark =>
      verdict && !i ? { point, kind: verdict } : { point, kind: 'text', text: String(i + 1) },
    ),
    // Буква под сыгранным камнем не нужна, а на группе, о которой спрашивают, стоит.
    ...free.filter(({ point }) => !played.some((own) => own.point === point)),
    ...signs
      .map((name) => pointOn(size, name))
      .flatMap((point): Mark[] => (stones.has(point) ? [{ point, kind: 'ring' }] : [])),
  ]
}

/** Доска с координатами. Ход вперёд ставит камень, любой другой переход меняет позицию сразу. */
export function LessonBoard(props: LessonBoardProps) {
  const { size = SIZE, frames, at, setup, label, letters, signs = NO_SIGNS, verdict, shown, onPick } = props
  const whole = useMemo(() => wholeBoard(size), [size])
  const part = shown ?? whole
  const [view, setView] = useState<BoardView | null>(null)
  // Тень не обрезана по краям, а на телефоне не шире полей страницы.
  const isPhone = useIsPhone()
  const before = useRef<Frame>(undefined)
  const { canPress, leave, move } = useAim(view, props.aim, size)
  useEffect(() => view?.setView(part), [view, part])
  useEffect(() => {
    if (!view) return
    const { black, white, move } = frames[at]!
    const marks = marksOf({ frames, at, setup, letters, signs, verdict }, part)
    const isNext = at > 0 && before.current === frames[at - 1]
    before.current = frames[at]!
    if (!isNext || !move) {
      view.setStones(black, white)
      return view.marks(marks)
    }
    let isOld = false
    void view.place(move.point, move.color, { last: false }).then(() => {
      if (isOld) return
      view.setStones(black, white)
      view.marks(marks)
    })
    return () => {
      isOld = true
    }
  }, [view, frames, at, setup, letters, signs, verdict, part])
  return (
    <div
      className={cx(styles['board'], canPress && styles['aimed'])}
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={({ clientX, clientY }) => {
        const point = view?.pick(clientX, clientY)
        leave()
        if (point) onPick?.(point)
      }}
    >
      <div role="img" aria-label={label} className={styles['canvas']}>
        <PlainBoard ref={setView} className={styles['canvas']} coords pad={isPhone ? 28 : 48} />
      </div>
      <StudyButton study={() => studied(props)} />
    </div>
  )
}
