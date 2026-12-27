// Законченные партии с сайта Fox. Пароль не нужен, но браузеру их сайт не отвечает: спрашивает сервер.
import type { FoxPast, FoxPastGame, FoxPlayer } from '@tropa/protocol'
import { need } from '../fault.ts'
import { resultOf } from './ending.ts'

const PATIENCE = 12e3
/** Столько партий Fox отдаёт за раз. */
const PAGE = 100
const CHINESE = 1

type Raw = Record<string, unknown>
const isRaw = (value: unknown): value is Raw => !!value && typeof value === 'object'
const line = (value: unknown): string => (typeof value === 'string' ? value.trim().slice(0, 40) : '')

export class FoxWeb {
  private readonly site: string

  constructor(site: string) {
    this.site = site
  }

  /**
   * who: ник или номер аккаунта. Ники недавних аккаунтов сайт Fox не находит, а партии по номеру отдаёт.
   * after: номер партии, после которой продолжать.
   */
  async games(who: string | number, after: string | null): Promise<FoxPast> {
    const { uid, name } = typeof who === 'number' ? { uid: who, name: '' } : await this.find(who)
    const { chesslist } = await this.ask('yehuDiamond/chessbook_local/YHWQFetchChessList', {
      srcuid: '0',
      dstuid: String(uid),
      type: '1',
      lastCode: after ?? '0',
      searchkey: '',
      uin: String(uid),
    })
    const list = Array.isArray(chesslist) ? chesslist.filter(isRaw) : []
    const last = list.at(-1)?.['chessid']
    return {
      uid,
      name: name || nameIn(list, uid),
      games: list.flatMap(readGame),
      more: list.length >= PAGE && typeof last === 'string' ? last : null,
    }
  }

  private async find(name: string): Promise<{ uid: number; name: string }> {
    const player = await this.ask('getFechInfo/wxnseed/txwq_fetch_personal_info', {
      srcuid: '0',
      username: name,
    })
    const uid = Number(player['uid'])
    need(uid > 0, 'fox_unknown', 404)
    return { uid, name: line(player['username']) || name }
  }

  async record(id: string): Promise<string> {
    const { chess } = await this.ask('yehuDiamond/chessbook_local/YHWQFetchChess', { chessid: id })
    need(typeof chess === 'string' && chess, 'none', 404)
    return chess
  }

  private async ask(path: string, query: Record<string, string>): Promise<Raw> {
    const answer: unknown = await fetch(`${this.site}/${path}?${new URLSearchParams(query)}`, {
      signal: AbortSignal.timeout(PATIENCE),
    })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
    need(isRaw(answer), 'fox_silent', 502)
    return answer
  }
}

const nameOf = (raw: Raw, side: 'black' | 'white') => line(raw[`${side}nick`]) || line(raw[`${side}enname`])
/** Как игрок подписан в своих партиях. */
function nameIn(list: Raw[], uid: number): string {
  const [last] = list
  if (!last) return ''
  return nameOf(last, Number(last['whiteuid']) === uid ? 'white' : 'black')
}

function readGame(raw: Raw): FoxPastGame[] {
  const number = (name: string) => Number(raw[name]) || 0
  const player = (side: 'black' | 'white'): FoxPlayer => ({
    name: nameOf(raw, side),
    grade: typeof raw[`${side}dan`] === 'number' ? number(`${side}dan`) : null,
    bot: false,
  })
  const [id, n] = [raw['chessid'], number('boardsize')]
  if (typeof id !== 'string' || !Number.isInteger(n) || n < 2 || n > 19) return []
  const unit = number('rule') === CHINESE ? 50 : 100
  return [
    {
      id,
      n,
      komi: number('komi') / unit,
      handicap: number('handicap'),
      players: { B: player('black'), W: player('white') },
      count: number('movenum'),
      result: resultOf(number('winner'), number('point'), number('reason'), unit),
      at: number('gamestarttime') * 1000,
    },
  ]
}
