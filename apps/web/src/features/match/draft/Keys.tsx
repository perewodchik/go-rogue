// Кнопки партии: какие есть у соперника с тропы, по ссылке, на OGS и на Fox.
import { Button, cx, Icon, type IconName } from '@tropa/ui'
import { useStore } from 'zustand'
import { GoButton } from '../../../table/index.ts'
import { FULL_HELP, type HelpKind } from '../game.ts'
import type { Match, PlayCard } from '../match.ts'
import styles from './Keys.module.css'
import type { SimMode } from './scenarios.ts'
import type { RequestKind } from './use-requests.ts'

interface Key {
  icon: IconName
  label: string
  /** Что делает, если одного слова мало. */
  about: string
  disabled: boolean
  /** Сколько раз ещё можно. */
  left?: number
  press(): void
}
export interface KeysProps {
  mode: SimMode
  match: Match
  card: PlayCard
  requests: { ask(kind: RequestKind): void; isAsking: boolean }
}

function helpKeys({ match, card }: KeysProps): Key[] {
  const all: { kind: HelpKind; label: string; about: string }[] = [
    { kind: 'tea', label: 'Чай', about: 'Показать ход' },
    { kind: 'sand', label: 'Песок', about: 'Ход назад' },
    { kind: 'fan', label: 'Веер', about: 'Оценить счёт' },
  ]
  return all.flatMap(({ kind, ...words }) => {
    const left = card.help?.[kind]
    if (left === undefined) return []
    const isUseless = left <= 0 || (kind === 'sand' && !card.canTakeBack)
    return { ...words, icon: kind, left, disabled: card.busy || isUseless, press: () => match.press(kind) }
  })
}

function keysOf(props: KeysProps): Key[] {
  const { mode, match, card, requests } = props
  const isStuck = card.busy || requests.isAsking
  const request = (kind: RequestKind, icon: IconName, label: string, about: string, can = true): Key => ({
    ...{ icon, label, about },
    disabled: isStuck || !can,
    press: () => requests.ask(kind),
  })
  const resign: Key = {
    ...{ icon: 'resign', label: 'Сдаться', about: 'Сдаться' },
    disabled: requests.isAsking,
    press: () => match.press('resign'),
  }
  const pass: Key = {
    ...{ icon: 'pass', label: 'Пас', about: 'Пропустить ход' },
    disabled: isStuck,
    press: () => match.press('pass'),
  }
  if (mode === 'bot') return [...helpKeys(props), resign, pass]
  const undo = request('undo', 'undo', 'Назад', 'Попросить вернуть ход', card.canTakeBack)
  if (mode !== 'fox') return [resign, undo, pass]
  const count = request('count', 'count', 'Счёт', 'Предложить посчитать')
  return [resign, count, undo, request('draw', 'draw', 'Ничья', 'Предложить ничью'), pass]
}

export function Keys(props: KeysProps) {
  const { match, card } = props
  if (card.resigning)
    return (
      <div className={styles['choice']} data-part>
        <Button onClick={() => match.press('stay')}>Играть дальше</Button>
        <Button variant="primary" onClick={() => match.press('flag')}>
          Сдаться
        </Button>
      </div>
    )
  const keys = keysOf(props)
  return (
    <div className={cx(styles['keys'], keys.length > 3 && styles['many'])} data-part>
      {keys.map(({ icon, label, about, left, disabled, press }) => (
        <button key={label} type="button" title={about} disabled={disabled} onClick={press}>
          <Icon name={icon} />
          <span>{label}</span>
          {left !== undefined && <Left count={left} />}
        </button>
      ))}
    </div>
  )
}

const Left = ({ count }: { count: number }) => (
  <i aria-label={`осталось: ${Math.max(0, count)}`}>
    {Array.from({ length: FULL_HELP }, (_, i) => (
      <b key={i} className={cx(i >= count && styles['gone'])} />
    ))}
  </i>
)

/** Кнопки подсчёта, итога и разбора. */
export function TalkKeys({ match: { desk } }: { match: Match }) {
  const { go, onward, alt, isBusy } = useStore(desk.state, (state) => state.content)
  if (!go && !alt) return null
  return (
    <div className={styles['choice']} data-part>
      {alt && (
        <Button disabled={isBusy} onClick={() => desk.choose('alt')}>
          {alt}
        </Button>
      )}
      {go && <GoButton go={go} onward={onward} isBusy={isBusy} choose={desk.choose} />}
    </div>
  )
}
