// Условия партии на OGS: одни для своей заявки, другие для бота. Помнятся в браузере.
import { type Color, maxHandicap } from '@tropa/go'
import { create } from 'zustand'
import { readJson, writeJson } from '../../../platform/index.ts'
import { botClock, takesGame, takesHandicap, takesSize } from '../core/bot-rules.ts'
import { clockFor } from '../core/time.ts'
import type { OgsBot, OgsTime, Pace } from '../core/types.ts'

export const SIZES = [9, 13, 19] as const
export const PACES: readonly Pace[] = ['blitz', 'rapid', 'live', 'correspondence']
/** Сила, пока OGS не назвал настоящую: 22 кю. */
export const NEWCOMER = 8
/** OGS сам подберёт фору по силе. */
export const AUTO = -1

export interface Terms {
  size: number
  pace: Pace
  /** null: решит OGS. */
  color: Color | null
  rules: 'japanese' | 'chinese'
  handicap: number
  ranked: boolean
}
export interface OfferTerms extends Terms {
  /** null: обычное для этих правил. */
  komi: number | null
  /** Только соперники примерно моей силы. */
  isNear: boolean
  /** Название партии. Пустое: подставим своё. */
  title: string
}
export const TITLE = 'Tropa'
interface Choice {
  bot: Terms
  offer: OfferTerms
}

const KEY = 'tropa.ogs.terms.v1'
const FRESH: Terms = {
  size: 9,
  pace: 'rapid',
  color: null,
  rules: 'japanese',
  handicap: 0,
  ranked: false,
}
function readChoice(): Choice {
  const saved = readJson<Partial<Choice>>(KEY)
  return {
    bot: { ...FRESH, ...saved?.bot },
    offer: { ...FRESH, komi: null, isNear: true, title: '', ...saved?.offer },
  }
}
export const useChoice = create<Choice>()(readChoice)
useChoice.subscribe((choice) => writeJson(KEY, choice))

const settle = <T extends Terms>(terms: T): T => ({
  ...terms,
  handicap: Math.min(terms.handicap, maxHandicap(terms.size)),
})
export const setBot = (part: Partial<Terms>): void =>
  useChoice.setState(({ bot }) => ({ bot: settle({ ...bot, ...part }) }))
export const setOffer = (part: Partial<OfferTerms>): void =>
  useChoice.setState(({ offer }) => {
    const next = settle({ ...offer, ...part })
    // На рейтинг и с форой по силе коми назначает OGS. Другие правила: коми снова обычное.
    const isUsual = next.ranked || next.handicap < 0 || part.rules || part.handicap !== undefined
    return { offer: isUsual ? { ...next, komi: null } : next }
  })

const KOMI: Record<string, number> = { japanese: 6.5, korean: 6.5, nz: 7, ing: 8 }
/** Коми, которое OGS ставит сам. С форой по силе она ещё неизвестна: это коми без форы. */
export const usualKomi = ({ rules, handicap }: { rules: string; handicap: number }): number =>
  handicap > 0 ? 0.5 : (KOMI[rules] ?? 7.5)

/** То же, но так, чтобы бот согласился. Сам выбор не меняется: другой бот может и согласиться. */
export function fitBot(bot: OgsBot, terms: Terms, rank: number): Terms {
  const pick = <T>(all: readonly T[], wanted: T, can: (one: T) => unknown) =>
    can(wanted) ? wanted : (all.find(can) ?? wanted)
  const ranked = pick([false, true], terms.ranked, (is) => takesGame(bot, is, rank))
  return {
    ...terms,
    ranked,
    size: pick(SIZES, terms.size, (n) => takesSize(bot, n)),
    pace: pick(PACES, terms.pace, (pace) => botClock(bot, pace)),
    handicap: takesHandicap(bot, ranked) ? terms.handicap : 0,
  }
}

const ANY = 1000
const NEAR = 4
/** Тело заявки или вызова. */
/** Без форы цвет выпадает случайно. С форой чёрными играет тот, кто слабее. */
export function gameBody(terms: Terms & Partial<OfferTerms>, rank: number, time?: OgsTime | null): object {
  const { size, pace, color, rules, handicap, ranked, komi = null, isNear, title } = terms
  const clock = time ?? clockFor(pace)
  return {
    initialized: false,
    min_ranking: isNear ? Math.max(0, Math.floor(rank) - NEAR) : -ANY,
    max_ranking: isNear ? Math.ceil(rank) + NEAR : ANY,
    challenger_color: color === 'B' ? 'black' : color === 'W' ? 'white' : handicap ? 'automatic' : 'random',
    rengo_auto_start: 0,
    invite_only: false,
    game: {
      name: title?.trim() || TITLE,
      rules,
      ranked,
      width: size,
      height: size,
      handicap,
      komi_auto: komi === null ? 'automatic' : 'custom',
      komi,
      disable_analysis: true,
      initial_state: null,
      private: false,
      rengo: false,
      rengo_casual_mode: false,
      pause_on_weekends: false,
      time_control: clock.system,
      time_control_parameters: clock,
    },
  }
}
