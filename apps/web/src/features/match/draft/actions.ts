// Что можно сделать в партии. Новое действие, например «Анализ», дописывают сюда и решают, где ему место.
import type { IconName } from '@tropa/ui'
import type { HelpKind } from '../game.ts'
import type { Match, PlayCard } from '../match.ts'
import type { SimMode } from './scenarios.ts'
import type { RequestKind } from './use-requests.ts'

export interface Action {
  id: string
  icon: IconName
  label: string
  /** Что делает, если одного слова мало. */
  about: string
  /** row: в ряду под доской, не больше четырёх. menu: в «Ещё». */
  place: 'row' | 'menu'
  disabled: boolean
  /** Сколько раз ещё можно. */
  left?: number
  badge?: number
  /** Обратно не вернуть. */
  isGrave?: boolean
  press(): void
}
export interface ActionsFrom {
  mode: SimMode
  match: Match
  card: PlayCard
  requests: { ask(kind: RequestKind): void; isAsking: boolean }
  /** null: переписка и так на виду или писать некому. */
  chat: { unread: number; open(): void } | null
  onPass(): void
}

const HELP: { id: HelpKind; label: string; about: string }[] = [
  { id: 'tea', label: 'Чай', about: 'Показать ход' },
  { id: 'sand', label: 'Песок', about: 'Ход назад' },
  { id: 'fan', label: 'Веер', about: 'Оценить счёт' },
]
const helpActions = ({ match, card }: ActionsFrom): Action[] =>
  HELP.flatMap(({ id, ...words }) => {
    const left = card.help?.[id]
    if (left === undefined) return []
    const isUseless = left <= 0 || (id === 'sand' && !card.canTakeBack)
    const disabled = card.busy || isUseless
    return { ...words, id, icon: id, place: 'row', left, disabled, press: () => match.press(id) }
  })

function onlineActions({ mode, card, requests, chat }: ActionsFrom): Action[] {
  const isStuck = card.busy || requests.isAsking
  const request = (
    id: RequestKind,
    words: Pick<Action, 'label' | 'about' | 'place'>,
    can = true,
  ): Action => ({
    ...{ id, icon: id, ...words },
    disabled: isStuck || !can,
    press: () => requests.ask(id),
  })
  const talk: Action[] = chat
    ? [
        {
          ...{ id: 'chat', icon: 'chat', label: 'Чат', about: 'Написать сопернику', place: 'row' },
          disabled: false,
          badge: chat.unread,
          press: chat.open,
        },
      ]
    : []
  const undo = { label: 'Вернуть', about: 'Попросить вернуть ход', place: 'row' } as const
  const count = { label: 'Посчитать', about: 'Если соперник согласен', place: 'menu' } as const
  const draw = { label: 'Ничья', about: 'Если соперник согласен', place: 'menu' } as const
  return [
    ...talk,
    request('undo', undo, card.canTakeBack),
    ...(mode === 'fox' ? [request('count', count), request('draw', draw)] : []),
  ]
}

export function actionsOf(from: ActionsFrom): Action[] {
  const { mode, match, card, requests, onPass } = from
  return [
    ...(mode === 'bot' ? helpActions(from) : onlineActions(from)),
    {
      ...{ id: 'pass', icon: 'pass', label: 'Пас', about: 'Пропустить ход', place: 'row' },
      disabled: card.busy || requests.isAsking,
      press: onPass,
    },
    {
      ...{ id: 'resign', icon: 'resign', label: 'Сдаться', about: 'Партия запишется как поражение' },
      place: 'menu',
      isGrave: true,
      disabled: requests.isAsking,
      press: () => match.press('resign'),
    },
  ]
}
