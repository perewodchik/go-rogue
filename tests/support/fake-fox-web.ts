// Сайт Fox с законченными партиями понарошку. К настоящему проверки не ходят.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const ALL = 130
const PAGE = 100
export const FOX_UID = 501

/** Чем кончилась: победитель, разница, причина, правила, коми. */
const ENDS = [
  { winner: 1, point: 175, reason: 1, rule: 1, komi: 375 },
  { winner: 2, point: 250, reason: 1, rule: 0, komi: 650 },
  { winner: 1, point: -1, reason: 3, rule: 1, komi: 375 },
]
/** Партия с номером 1000 + k, новые первыми. */
const game = (k: number) => ({
  chessid: String(1000 + k),
  blackuid: FOX_UID,
  blacknick: '小狐',
  blackenname: 'tester',
  blackdan: 20,
  whitenick: '围棋爱好者',
  whiteenname: 'foe',
  whitedan: 108,
  movenum: 3,
  boardsize: 9,
  handicap: 0,
  gamestarttime: String(1_790_000_000 + k * 86400),
  ...ENDS[(ALL - k) % ENDS.length],
})
const SGF =
  '(;GM[1]FF[4]SZ[9]PB[小狐]PW[围棋爱好者]BR[3段]WR[P9段]KM[375]HA[0]RU[Chinese]RE[B+1.8];B[ee];W[cc]C[好];B[gc])'

export class FakeFoxWeb {
  readonly heard: string[] = []
  /** Сайт сломался. */
  isBroken = false
  /** Партий ещё не играли. */
  isEmpty = false
  private readonly server: Server

  private constructor() {
    this.server = createServer((req, res) => {
      this.heard.push(req.url!)
      const url = new URL(req.url!, 'http://fox')
      res.writeHead(this.isBroken ? 502 : 200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(this.answer(url)))
    })
  }
  static async open(): Promise<FakeFoxWeb> {
    const web = new FakeFoxWeb()
    await new Promise<void>((ready) => web.server.listen(0, '127.0.0.1', ready))
    return web
  }
  get url(): string {
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`
  }
  close(): Promise<void> {
    return new Promise((done) => this.server.close(() => done()))
  }

  private answer({ pathname, searchParams: query }: URL): object {
    if (pathname.endsWith('/txwq_fetch_personal_info')) {
      const isKnown = ['tester', '小狐'].includes(query.get('username')!)
      return { uid: isKnown ? FOX_UID : 0, username: isKnown ? '小狐' : '' }
    }
    if (pathname.endsWith('/YHWQFetchChessList')) {
      const last = Number(query.get('lastCode')) || Infinity
      const all = Array.from({ length: this.isEmpty ? 0 : ALL }, (_, i) => game(ALL - i))
      return { result: 0, chesslist: all.filter(({ chessid }) => Number(chessid) < last).slice(0, PAGE) }
    }
    return query.get('chessid') === '1' ? { result: 101200, chess: '' } : { result: 0, chess: SGF }
  }
}
