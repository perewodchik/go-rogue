// Симуляция: партия с персонажем, одетая другом, соперником с OGS или с Fox.
import { useStore } from 'zustand'
import type { StageAction, StageGame, StageSide } from '../../../table/index.ts'
import type { Match } from '../match.ts'
import { useStageGame } from '../use-stage-game.tsx'
import { MODE_META, type SimMode, type SimScenario } from './scenarios.ts'
import { useClocks } from './use-clocks.ts'
import { type RequestKind, useRequests } from './use-requests.ts'
import { useSimChat } from './use-sim-chat.ts'

interface Foe {
  name: string
  rank: string
  myRank: string
}
export function foeInfo(mode: SimMode, scenario: SimScenario): Foe {
  const meta = MODE_META[mode]
  const own = mode === scenario.mode ? scenario : null
  return {
    name: own?.onlineName || meta.foe,
    rank: own?.onlineRank || meta.foeRank,
    myRank: own?.myRank || meta.myRank,
  }
}

const COUNTED_FROM = 10
const KIND: Record<SimMode, string> = {
  bot: '',
  friend: 'С другом по ссылке',
  ogs: 'OGS · в рейтинг',
  fox: 'Fox · в зачёт',
}
const TERMS: Record<SimMode, string[]> = {
  bot: [],
  friend: ['5 мин + 3×30 с', 'По ссылке'],
  ogs: ['5 мин + 3×30 с', 'В рейтинг', 'Без подсказок'],
  fox: ['Бё-ёми 3×30 с', `В зачёт с хода ${COUNTED_FROM}`, 'Без подсказок'],
}

export function useSimGame(match: Match, mode: SimMode, scenario: SimScenario): StageGame {
  const game = useStageGame(match)
  const card = useStore(match.state, (state) => state.card)
  const foe = mode === 'bot' ? null : foeInfo(mode, scenario)
  const { moves } = game
  const chat = useSimChat(foe && foe.name, moves)
  const clocks = useClocks(mode, card?.turn ?? null)
  const requests = useRequests(match, card)
  if (!foe) return game
  const dress = (side: StageSide | null, rank: string) =>
    side && { ...side, rank, face: null, clock: clocks?.[side.color] ?? null }
  const isStuck = !!card?.busy || requests.isAsking
  const request = (id: RequestKind, words: Pick<StageAction, 'label' | 'about' | 'place'>) => ({
    ...{ id, icon: id, ...words },
    disabled: isStuck || (id === 'undo' && !card?.canTakeBack),
    press: () => requests.ask(id),
  })
  const usual = game.actions.filter(({ id }) => id === 'pass' || id === 'resign')
  const extra = [
    request('count', { label: 'Посчитать', about: 'Если соперник согласен', place: 'menu' }),
    request('draw', { label: 'Ничья', about: 'Если соперник согласен', place: 'menu' }),
  ]
  const { person: _, ...rest } = game
  return {
    ...rest,
    title: mode === 'fox' && moves < COUNTED_FROM ? `Fox · в зачёт с хода ${COUNTED_FROM}` : KIND[mode],
    terms: [...game.terms, ...TERMS[mode]],
    foe: dress(game.foe, foe.rank),
    me: dress(game.me, foe.myRank),
    news: game.ask ? game.news : requests.words || game.news,
    actions: [
      request('undo', { label: 'Вернуть', about: 'Попросить вернуть ход', place: 'row' }),
      ...(mode === 'fox' ? extra : []),
      ...usual.map((action) => ({ ...action, disabled: requests.isAsking || !!action.disabled })),
    ],
    chat,
  }
}
