// Шаги 3 и 6: вариант по кругу. Сначала с подсказками, в конце по памяти.
import { useI18n } from '@tropa/i18n'
import { useCallback, useState } from 'react'
import type { LineLesson, Turn } from './line.ts'
import { Round } from './Round.tsx'

const ROUNDS = [
  { title: 'Вы защищаете угол. Место хода отмечено', side: 'owner', help: 'board' },
  { title: 'Теперь вы пришли в чужой угол. Подсказка словами', side: 'comer', help: 'words' },
  { title: 'За обе стороны, без подсказок', side: 'both', help: 'none' },
] as const

/** Шаг 3: каждую линию три раза, подсказок всё меньше. */
export function Guided({ lesson: { parts }, onDone }: { lesson: LineLesson; onDone(): void }) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const count = parts.length * ROUNDS.length
  const { title, ...rules } = ROUNDS[at % ROUNDS.length]!
  const part = parts[Math.floor(at / ROUNDS.length)]!
  const isLast = at + 1 === count
  const note = isLast
    ? t('Всё сыграно. Дальше соперник начнёт ошибаться.')
    : rules.help === 'none'
      ? t('Готово. Теперь второй вариант.')
      : t('Готово. Ещё раз, но подсказок меньше.')
  return (
    <Round
      key={at}
      part={part}
      given={part.given}
      {...rules}
      title={t(title)}
      count={t('{k} из {n}', { k: at + 1, n: count })}
      note={() => note}
      hasEnd={rules.help === 'none'}
      onNext={isLast ? onDone : () => setAt(at + 1)}
    />
  )
}

/** Углы по очереди. Каждая попытка в новом месте, чтобы запоминалась форма, а не буквы на краю. */
export const TURNS: readonly Turn[] = [3, 5, 2, 4, 1, 6, 7]
/** Столько раз линию играют без ошибок и подсказок, чтобы занятие засчиталось. */
const TIMES = 3

interface MemoryProps {
  lesson: LineLesson
  /** Все линии сыграны без ошибок нужное число раз. */
  onPassed(): void
  onNext(): void
}
/** Шаг 6: линии в разных углах. Проход с ошибкой или подсказкой не в счёт. */
export function Memory({ lesson: { parts }, onPassed, onNext }: MemoryProps) {
  const { t } = useI18n()
  const [round, setRound] = useState(0)
  const [clean, setClean] = useState(0)
  const count = parts.length * TIMES
  // Две линии чередуются: так вспоминают, а не повторяют по инерции.
  const part = parts[clean % parts.length]!
  const left = (isClean: boolean) => count - clean - Number(isClean)
  const isLast = clean + 1 === count
  const over = useCallback((isClean: boolean) => isClean && isLast && onPassed(), [isLast, onPassed])
  return (
    <Round
      key={round}
      part={part}
      given={part.given}
      title={t('Сыграйте вариант за обе стороны')}
      count={t('{k} из {n}', { k: clean + 1, n: count })}
      side="both"
      help="none"
      turn={TURNS[round % TURNS.length]!}
      isSwapped={round % 2 === 0}
      note={(isClean) => {
        if (!isClean)
          return t('Сыграно, но с подсказкой или ошибкой. Этот раз не в счёт, попробуйте в другом углу.')
        const n = left(true)
        return n
          ? t('Без ошибок. Осталось ещё {k}.', { k: n })
          : t('Всё без ошибок, занятие пройдено. Завтра спросим этот вариант ещё раз.')
      }}
      onOver={over}
      onNext={(isClean) => {
        if (!left(isClean)) return onNext()
        setClean(clean + Number(isClean))
        setRound(round + 1)
      }}
    />
  )
}
