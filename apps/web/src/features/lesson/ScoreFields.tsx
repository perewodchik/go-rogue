import type { Color, Counting } from '@tropa/go'
import { i18n, useI18n } from '@tropa/i18n'
import { cx, Field } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import styles from './lesson.module.css'

export type Typed = Record<Color, string>

interface ScoreFieldsProps {
  /** Живёт дольше листа: после ошибки числа остаются на местах. */
  typed: Typed
  /** О ком спрашивают. */
  sides: readonly Color[]
  /** Поле одно, в нём разница. */
  isLead: boolean
  /** Уже ошиблись: над полями длинная подсказка. */
  isAgain: boolean
  counting: Counting
  /** Нет: пленников не было или при таком счёте они не нужны. */
  prisoners?: Record<Color, number>
  onEnter(): void
}

function rulesText(counting: Counting, hasPrisoners: boolean): string {
  const { t } = i18n.now
  if (counting === 'area') return t('Китайские правила: пустые пункты и свои камни, без коми.')
  return hasPrisoners
    ? t('Японские правила: пустые пункты и пленники, без коми.')
    : t('Считайте только территорию, то есть пустые пункты: без коми и пленников.')
}

/** Сколько очков у чёрных и у белых. */
export function ScoreFields({
  typed,
  sides,
  isLead,
  isAgain,
  counting,
  prisoners,
  onEnter,
}: ScoreFieldsProps) {
  const { t } = useI18n()
  const form = useRef<HTMLFormElement>(null)
  // Без списка зависимостей: каждая ошибка рисует форму заново, а набор цифр её не трогает.
  useEffect(() => {
    if (!isAgain) return
    // На коротком экране поля ушли бы под кнопку: важнее они, чем заголовок.
    // Кадром позже: новый разговор лист начинает сверху.
    const frame = requestAnimationFrame(() =>
      form.current?.querySelector('input')?.scrollIntoView({ block: 'nearest' }),
    )
    return () => cancelAnimationFrame(frame)
  })
  const labelOf = (color: Color) => (isLead ? t('Разница') : color === 'B' ? t('Чёрные') : t('Белые'))
  const noteOf = (color: Color) => {
    if (!prisoners) return undefined
    const { B: b, W: w } = prisoners
    return isLead
      ? t('Пленников у чёрных {b}, у белых {w}.', { b, w })
      : t('Пленников: {n}', { n: prisoners[color] })
  }
  return (
    <form
      ref={form}
      className={cx(styles['score'], sides.length === 1 && styles['single'])}
      onSubmit={(event) => {
        event.preventDefault()
        onEnter()
      }}
    >
      {sides.map((color) => (
        <Field
          key={color}
          label={labelOf(color)}
          note={noteOf(color)}
          inputMode="numeric"
          maxLength={3}
          defaultValue={typed[color]}
          onInput={({ currentTarget: input }) => {
            input.value = input.value.replace(/\D/g, '')
            typed[color] = input.value
          }}
        />
      ))}
      <p className={styles['rules']}>{rulesText(counting, !!prisoners)}</p>
      {/* Без неё Enter из двух полей форму не отправит. */}
      <button type="submit" hidden />
    </form>
  )
}
