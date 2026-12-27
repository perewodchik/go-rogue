// Чьи партии ищем и что уже нашли. Помнится до закрытия страницы: из партии возвращаются к тому же списку.
import { type Color, parseSgf, SgfError } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { createStore, type StoreApi } from 'zustand'
import { open, type Replay } from '../../../nav/index.ts'
import { errorText, ServerError } from '../../../platform/index.ts'
import { sgfProblem } from '../open-sgf.ts'
import { fromSgf } from '../replays.ts'
import { foxPast } from './fox-past.ts'
import { ogsPast } from './ogs-past.ts'
import type { PastGame, PastPage, PastServer, PastSource } from './past-game.ts'

const SHOWN = 10

interface PastState {
  /** Как просили ник, чьи партии в found. */
  asked: string
  /** Номер игрока, если его знали заранее. */
  id: number | undefined
  /** null: ещё не искали. */
  found: PastPage | null
  /** Сколько партий на экране: остальные уже пришли и ждут. */
  shown: number
  /** list: ищем партии. Иначе номер партии, которую открываем. */
  busy: string | null
  flaw: string
}

export class Past {
  readonly state: StoreApi<PastState> = createStore(() => ({
    asked: '',
    id: undefined,
    found: null,
    shown: SHOWN,
    busy: null,
    flaw: '',
  }))
  private readonly source: PastSource

  constructor(source: PastSource) {
    this.source = source
  }

  private first(name: string, id: number | undefined) {
    return this.source.page(name, id ? this.source.first(id) : null)
  }
  /** id: номер игрока, если известен. */
  find(name: string, id?: number): Promise<void> {
    return this.work('list', async () => {
      const found = await this.first(name, id)
      this.state.setState({ asked: name, id, found, shown: SHOWN })
    })
  }

  /** Список уже на экране: новые партии подставятся в него сами, без ожидания. */
  async refresh(): Promise<void> {
    const { asked, id, found, shown } = this.state.getState()
    // Долистали до старых партий: не сбиваем.
    if (!found || shown > SHOWN) return
    const fresh = await this.first(asked, id).catch(() => null)
    // Пока спрашивали, список сменили или дочитали дальше.
    if (fresh && this.state.getState().found === found) this.state.setState({ found: fresh })
  }

  more(): Promise<void> {
    return this.work('list', async () => {
      const { found, shown } = this.state.getState()
      if (!found) return
      const next = shown + SHOWN
      if (found.games.length < next && found.more) {
        const { games, more } = await this.source.page(found.name, found.more)
        this.state.setState({ found: { ...found, games: [...found.games, ...games], more } })
      }
      this.state.setState({ shown: next })
    })
  }

  open(game: PastGame): Promise<void> {
    return this.work(game.id, async () => {
      const name = this.state.getState().found?.name ?? ''
      const replay = toReplay(game, await this.source.record(game.id), name)
      open({ kind: 'replay', replay })
    })
  }

  async work(busy: string, job: () => Promise<void>): Promise<void> {
    if (this.state.getState().busy) return
    this.state.setState({ busy, flaw: '' })
    try {
      await job()
    } catch (error) {
      this.state.setState({ flaw: flawText(error) })
    } finally {
      this.state.setState({ busy: null })
    }
  }
}

function flawText(error: unknown): string {
  if (error instanceof ServerError) {
    if (error.code !== 'fox_unknown') return errorText(error)
    return `${errorText(error)}. ${i18n.now.t('Fox находит по нику не всех, попробуйте ссылку на партию.')}`
  }
  return error instanceof SgfError ? sgfProblem(error) : (error as Error).message
}

/** Ходы берём из записи, а имена, силу, коми и итог из списка: в записи Fox они в своих единицах. */
export function toReplay(game: PastGame, sgf: string, name: string): Replay {
  const { players, komi, result, at, url } = game
  const isHere = (color: Color) => players[color].name.toLowerCase() === name.toLowerCase()
  return {
    ...fromSgf(parseSgf(sgf)),
    komi,
    players,
    me: isHere('B') ? 'B' : isHere('W') ? 'W' : null,
    result,
    date: at ? i18n.now.date(at, DAY) : '',
    ...(url && { url }),
  }
}
export const DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }

export const pasts: Record<PastServer, Past> = { fox: new Past(foxPast), ogs: new Past(ogsPast) }
