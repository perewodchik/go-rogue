import { maxHandicap } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { ClockKind } from '@tropa/protocol'
import { Button, cx, NoteBox, type Option, Segmented, Stepper, TextInput } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { chosenName, useAccount } from '../../../model/index.ts'
import { errorText, request } from '../../../platform/index.ts'
import { introduce } from '../who.ts'
import { choose, setInvite, stepHandicap, stepKomi, useChoice } from './choice.ts'
import styles from './FriendPane.module.css'

const handicapText = (handicap: number, { t }: Translator): string => {
  if (!handicap) return t('Нет')
  return handicap === 1 ? t('Без коми') : t('{n} камень|{n} камня|{n} камней', { n: handicap })
}
const clockHint = (clock: ClockKind, { t }: Translator): string =>
  ({
    day: t('На каждый ход есть сутки. Кто не сходил за день, проиграл.'),
    none: t('Можно играть хоть неделю: партия ждёт обоих.'),
    '10+5': t('Каждый ход добавляет 5 секунд. Часы пойдут после первых двух ходов.'),
    '20+10': t('Каждый ход добавляет 10 секунд. Часы пойдут после первых двух ходов.'),
  })[clock]

/** Условия новой партии и кнопка «Создать ссылку». */
export function InviteForm() {
  const { t } = useI18n()
  const isGuest = useAccount((account) => !account.user)
  const [name, setName] = useState(chosenName)
  const { create, isBusy, flaw } = useCreate(name)
  return (
    <>
      <div>
        <h1>{t('Партия с другом')}</h1>
        <p>{t('Выберите условия и отправьте ссылку. Другу не нужен аккаунт.')}</p>
      </div>
      <Terms />
      {isGuest && (
        <div className={styles['line']}>
          <label htmlFor="friend-name">{t('Ваше имя')}</label>
          <TextInput
            id="friend-name"
            maxLength={24}
            autoComplete="nickname"
            placeholder={t('Гость')}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && create()}
          />
        </div>
      )}
      {flaw && (
        <NoteBox small tone="bad" role="alert">
          {flaw}
        </NoteBox>
      )}
      <Button variant="primary" wide className={styles['make']} disabled={isBusy} onClick={create}>
        {t('Создать ссылку')}
      </Button>
    </>
  )
}

function useCreate(name: string) {
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const create = async () => {
    if (isBusy) return
    setBusy(true)
    setFlaw('')
    const choice = useChoice.getState()
    try {
      const { game } = await request('POST /api/games', { ...choice, ...introduce(name) })
      const { id, n, komi, handicap, color } = game
      setInvite({ id, n, komi, handicap, color, clock: choice.clock })
      document.querySelector('main')!.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setFlaw(errorText(error))
      setBusy(false)
    }
  }
  return { create: () => void create(), isBusy, flaw }
}

function Terms() {
  const i18n = useI18n()
  const { t, num } = i18n
  const { n, color, handicap, komi, clock } = useChoice()
  const sizes = [9, 13, 19].map((value) => ({ value, label: `${value}×${value}` }))
  return (
    <>
      <Choose label={t('Доска')} options={sizes} value={n} onChange={(n) => choose({ n })} />
      <Choose
        label={t('Ваш цвет')}
        options={[
          { value: 'black', label: t('Чёрные') },
          { value: 'white', label: t('Белые') },
          { value: 'random', label: t('Случайно'), disabled: handicap > 0 },
        ]}
        value={color}
        onChange={(color) => choose({ color })}
      />
      <div className={styles['counts']}>
        <Count
          label={t('Фора чёрным')}
          text={handicapText(handicap, i18n)}
          canLess={handicap > 0}
          canMore={handicap < maxHandicap(n)}
          onStep={stepHandicap}
        />
        <Count
          label={t('Коми белым')}
          text={num(komi)}
          canLess={komi > 0.5}
          canMore={komi < 20.5}
          onStep={stepKomi}
        />
      </div>
      <Choose
        label={t('Время')}
        options={[
          { value: 'none', label: t('Без часов') },
          { value: '10+5', label: t('10 минут') },
          { value: '20+10', label: t('20 минут') },
        ]}
        value={clock}
        onChange={(clock) => choose({ clock })}
      />
      <p className={styles['hint']}>{clockHint(clock, i18n)}</p>
    </>
  )
}

/** isInline: и на телефоне подпись слева от выбора. */
function Line({ label, isInline, children }: { label: string; isInline?: boolean; children: ReactNode }) {
  return (
    <div className={cx(styles['line'], isInline && styles['inline'])}>
      <span>{label}</span>
      {children}
    </div>
  )
}
interface ChooseProps<Value> {
  label: string
  options: Option<Value>[]
  value: Value
  onChange(value: NoInfer<Value>): void
}
function Choose<Value extends string | number>(choice: ChooseProps<Value>) {
  return (
    <Line label={choice.label} isInline>
      <Segmented {...choice} width="fill" />
    </Line>
  )
}
interface CountProps {
  label: string
  text: string
  canLess: boolean
  canMore: boolean
  onStep(by: number): void
}
function Count(count: CountProps) {
  const { t } = useI18n()
  return (
    <Line label={count.label}>
      <Stepper {...count} less={t('Меньше')} more={t('Больше')} />
    </Line>
  )
}
