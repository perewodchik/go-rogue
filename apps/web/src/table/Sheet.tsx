import { people } from '@tropa/content'
import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon, Mentor, NoteBox, StepDots, StoneDot } from '@tropa/ui'
import { type ReactNode, useEffect, useImperativeHandle, useRef } from 'react'
import { useStore } from 'zustand'
import { faceOf } from '../model/index.ts'
import type { Choice, Desk, SheetContent } from './desk.ts'
import { OptionList } from './OptionList.tsx'
import { useOverBoard } from './over-board.ts'
import { useRoomAbove } from './use-room-above.ts'
import styles from './Sheet.module.css'

/** Лист рядом с доской, на узком окне под ней или над ней, см. OverBoard. */
export function Sheet({ className, ref, talk, children }: SheetProps) {
  const isOver = useOverBoard()
  const sheet = useRef<HTMLElement>(null)
  useImperativeHandle(ref, () => sheet.current!)
  useRoomAbove(sheet, isOver, talk)
  return (
    <aside
      ref={sheet}
      className={cx(styles['sheet'], className, isOver && styles['over'])}
      aria-live="polite"
      data-sheet
    >
      {children}
    </aside>
  )
}
export interface SheetProps {
  className?: string
  ref?: React.Ref<HTMLElement>
  /** Меняется, когда на листе другой разговор: лист над доской занимает место заново. */
  talk?: unknown
  children: ReactNode
}

const SHAKE = [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` }))

/** Что сделать сейчас. shakes растёт, когда щёлкнули мимо: строка вздрагивает. */
export function Act({
  stone,
  shakes = 0,
  children,
}: {
  stone?: Color
  shakes?: number
  children: ReactNode
}) {
  const line = useRef<HTMLParagraphElement>(null)
  const seen = useRef(shakes)
  useEffect(() => {
    if (seen.current !== shakes) line.current!.animate(SHAKE, 320)
    seen.current = shakes
  }, [shakes])
  return (
    <p ref={line} className={styles['act']}>
      {stone && <StoneDot color={stone} />}
      {children}
    </p>
  )
}

function Words({ title, body, note, tone }: SheetContent) {
  if (!title && !body && !note) return null
  return (
    <div className={styles['say']}>
      {title && <h2>{title}</h2>}
      {body && <p>{body}</p>}
      {note && <NoteBox tone={tone}>{note}</NoteBox>}
    </div>
  )
}

type Choose = (choice: Choice) => void

type GoProps = Pick<SheetContent, 'go' | 'onward' | 'isBusy'> & { choose: Choose }

/** Главная кнопка. Если она ведёт дальше, на ней стрелка. */
export function GoButton({ go, onward, isBusy, choose }: GoProps) {
  return (
    <Button variant="primary" wide disabled={isBusy} onClick={() => choose('go')} data-main>
      {go}
      {onward && <Icon name="forward" />}
    </Button>
  )
}

function Buttons({ alt, go, onward, isBusy, choose }: SheetContent & { choose: Choose }) {
  if (!alt && !go) return null
  return (
    <div className={styles['end']}>
      {alt && (
        <Button disabled={isBusy} onClick={() => choose('alt')}>
          {alt}
        </Button>
      )}
      {go && <GoButton go={go} onward={onward} isBusy={isBusy} choose={choose} />}
    </div>
  )
}

function Links({ links, choose }: SheetContent & { choose: Choose }) {
  if (!links?.length) return null
  return (
    <div className={styles['links']}>
      {links.map(({ choice, label, icon }) => (
        <button key={choice} type="button" onClick={() => choose(choice)}>
          <Icon name={icon} />
          {label}
        </button>
      ))}
    </div>
  )
}

/** Какой идёт шаг. В уроке по кружкам возвращаются к пройденным шагам, а справа виден номер урока. */
function Steps({ desk, steps }: { desk: Desk; steps: NonNullable<SheetContent['steps']> }) {
  const { t } = useI18n()
  const walk = useStore(desk.state, (state) => state.walk)
  const labelOf = (i: number) => t('Шаг {i} из {n}', { i: i + 1, n: steps.count })
  return (
    <div className={styles['steps']}>
      <StepDots
        oneLine
        label={steps.at < steps.count ? labelOf(steps.at) : t('Все шаги пройдены')}
        at={steps.at}
        count={steps.count}
        {...(steps.solved !== undefined && { solved: steps.solved })}
        walk={walk && { ...walk, labelOf }}
      />
      {steps.number !== undefined && (
        <span className={styles['lessonNo']} title={t('Урок {n}', { n: steps.number })}>
          <em>{t('Урок')}</em> <b>{steps.number}</b>
        </span>
      )}
    </div>
  )
}

/** Лист партии с человеком и записи. tall: до самого низа. */
export function PairSheet({ tall, className, ...rest }: SheetProps & { tall?: boolean }) {
  return (
    <Sheet className={cx(styles['plain'], styles['pair'], tall && styles['tall'], className)} {...rest} />
  )
}
/** Заголовок и текст. */
export function SheetText({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cx(styles['say'], className)}>{children}</div>
}
/** Кнопки внизу листа. row: в ряд, если помещаются. */
export function SheetEnd({ row, children }: { row?: boolean; children: ReactNode }) {
  return <div className={cx(styles['end'], row && styles['row'])}>{children}</div>
}

/** Лист занятия: рисует то, что написал сценарий. pair: лист партии с человеком. */
export function DeskSheet({ desk, pair }: { desk: Desk; pair?: boolean }) {
  const { t } = useI18n()
  const { content, shakes } = useStore(desk.state)
  const { steps, mentor, top, act, stone, options, foot } = content
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    sheet.current!.scrollTop = 0
    sheet.current!.querySelector<HTMLElement>('[data-main]')?.focus({ preventScroll: true })
  }, [content])
  const pinned = !!steps || !!top || content.pinned
  const look = cx(
    styles['plain'],
    pinned && styles['pinned'],
    !!steps && styles['stepped'],
    pair && `${styles['pair']} ${styles['tall']}`,
  )
  const who = mentor && (
    <Mentor face={faceOf(mentor.who)} name={t(people[mentor.who].name)} warning={mentor.warning} />
  )
  return (
    <Sheet ref={sheet} className={look}>
      {steps && <Steps desk={desk} steps={steps} />}
      {top ? (
        <div className={styles['top']}>
          {top}
          {who}
        </div>
      ) : (
        who
      )}
      <Words {...content} />
      {act && (
        <Act stone={stone} shakes={shakes}>
          {act}
        </Act>
      )}
      {options && <OptionList className={styles['options']} options={options} onChoose={desk.choose} />}
      {foot?.(desk.choose)}
      <Links {...content} choose={desk.choose} />
      <Buttons {...content} choose={desk.choose} />
    </Sheet>
  )
}
