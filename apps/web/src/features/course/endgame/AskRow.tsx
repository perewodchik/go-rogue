// Доска слева, слова и ответы справа: общий вид заданий курса «Конец партии».
import { useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import type { ReactNode } from 'react'
import { Foot } from '../corners/Foot.tsx'
import styles from '../corners/corners.module.css'
import type { Position } from './table.ts'

/** Что получает каждый вид задания. */
export interface AskProps {
  position: Position
  why: string | undefined
  count: string
  /** isClean: верно с первого раза. */
  onNext(isClean: boolean): void
}
interface AskRowProps {
  /** Доска. */
  children: ReactNode
  count: string
  title: string
  ask: ReactNode
  /** Кнопки под вопросом. */
  options?: ReactNode
  note?: { tone: 'ok' | 'bad'; title: string; text: string } | undefined
  /** Кнопки у нижнего края. */
  extra?: ReactNode
  /** Нет: ещё не решено. */
  onNext: (() => void) | undefined
}
export const AskRow = ({ children, count, title, ask, options, note, extra, onNext }: AskRowProps) => (
  <div className={styles['row']}>
    {children}
    <div className={styles['side']}>
      <div className={styles['content']}>
        <p className={styles['count']}>{count}</p>
        <h3>{title}</h3>
        <p>{ask}</p>
        {options}
        {note && (
          <NoteBox tone={note.tone} role="status">
            <b>{note.title}</b> {note.text}
          </NoteBox>
        )}
      </div>
      {extra}
    </div>
    <Foot onNext={onNext} />
  </div>
)

interface PickProps<T> {
  label: string
  list: readonly { value: T; text: string }[]
  chosen: T | undefined
  onPick(value: T): void
}
/** Ряд кнопок, нажата одна. */
export const Pick = <T extends string | number>({ label, list, chosen, onPick }: PickProps<T>) => (
  <div className={styles['options']} role="group" aria-label={label}>
    {list.map(({ value, text }) => (
      <button key={value} type="button" aria-pressed={value === chosen} onClick={() => onPick(value)}>
        {text}
      </button>
    ))}
  </div>
)

export function useYouPlay(color: 'B' | 'W'): string {
  const { t } = useI18n()
  return color === 'B' ? t('Вы играете чёрными') : t('Вы играете белыми')
}
