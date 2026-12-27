// OGS понарошку: отвечает на те же сообщения, что настоящий, но партии и соперник в руках у проверки.
// Настоящий сайт проверки не трогают.
import { OFFERS } from './ogs-offers.ts'
import { PAST, PAST_SGF } from './ogs-past.ts'
import type { BrowserContext, WebSocketRoute } from '@playwright/test'

const ME = { id: 77, username: 'anya', ranking: 21.4 }
const FOE = { id: 88, username: 'Boris', rank: 22.3 }
export const LOGGED = {
  token: 'test-token',
  fresh: 'test-fresh',
  till: Date.UTC(2100, 0, 1),
  client: 'test-client',
  user: { id: ME.id, name: ME.username, rank: ME.ranking },
}

const player = (id: number, username: string, rank: number) => ({ id, username, rank })
const live = (id: number, width: number, black: [string, number], white: [string, number], move: number) => ({
  id,
  width,
  height: width,
  black: player(id * 10, ...black),
  white: player(id * 10 + 1, ...white),
  move_number: move,
  rengo: false,
  private: false,
})
const LIVE = [
  live(501, 19, ['Hoshino', 38.2], ['Baduk_Queen', 37.6], 141),
  live(502, 9, ['kata-fan', 31], ['moyo9', 30.4], 24),
  live(503, 19, ['Long_Name_Of_A_Player', 35.1], ['Wu', 34.9], 77),
  live(504, 13, ['tengen', 29.2], ['Sente', 28.8], 40),
  live(505, 19, ['Ishida', 33.3], ['Park', 33.1], 201),
  live(506, 19, ['Nobi', 32.3], ['Kosumi', 32.1], 12),
  { ...live(507, 19, ['Secret', 32.3], ['Room', 32.1], 12), private: true },
]
const bot = (id: number, username: string, ranking: number, more: object = {}) => ({
  id,
  username,
  ranking,
  config: {
    allowed_board_sizes: 'all',
    allowed_rapid_settings: { fischer: { initial_time_range: [60, 120] } },
    ...more,
  },
})
const BOTS = {
  901: bot(901, 'amybot-beginner', 12),
  902: bot(902, 'kata-bot', 38),
  903: bot(903, 'Spoon', 20),
  904: bot(904, 'only19', 21, { allowed_board_sizes: [19] }),
  905: bot(905, 'hidden', 21, { hidden: true }),
}

type Raw = [number, number, number]
interface Game {
  id: number
  data: Record<string, unknown> & { moves: Raw[]; players: Record<'black' | 'white', object> }
}

const TIME = { thinking_time: 180, periods: 3, period_time: 30 }
/** Начатая партия. mine: наш цвет, null: чужая. */
function newGame(id: number, width: number, mine: 'black' | 'white' | null, moves: Raw[] = []): Game {
  const me = { id: ME.id, username: ME.username, rank: ME.ranking }
  const [black, white] =
    mine === 'black'
      ? [me, FOE]
      : mine === 'white'
        ? [FOE, me]
        : [player(5020, 'kata-fan', 31), player(5021, 'moyo9', 30.4)]
  const data = {
    width,
    height: width,
    komi: 6.5,
    handicap: 0,
    ranked: !mine,
    initial_player: 'black',
    initial_state: { black: '', white: '' },
    moves,
    phase: 'play',
    removed: '',
    players: { black, white },
  }
  return { id, data }
}

export class FakeOgs {
  /** Что присылал браузер: [имя, данные]. */
  readonly heard: [string, Record<string, unknown>][] = []
  /** Что просили обычными запросами. */
  readonly asked: string[] = []
  /** Тело последнего запроса, который что-то меняет. */
  sent: Record<string, unknown> | null = null
  readonly games = new Map<number, Game>()
  private readonly now: () => number
  private socket: WebSocketRoute | null = null
  private isClosed = false

  constructor(now: () => number = Date.now) {
    this.now = now
    this.games.set(
      502,
      newGame(502, 9, null, [
        [4, 4, 900],
        [2, 6, 900],
        [6, 2, 900],
        [6, 6, 900],
        [3, 2, 900],
      ]),
    )
    this.games.set(700, newGame(700, 9, 'black'))
  }

  async attach(context: BrowserContext): Promise<void> {
    await context.route(/online-go\.com/, async (route) => {
      const request = route.request()
      const path = new URL(request.url()).pathname
      this.asked.push(`${request.method()} ${path}`)
      if (request.method() === 'POST') this.sent = request.postDataJSON() as Record<string, unknown>
      const answer = this.answer(path, new URL(request.url()).searchParams.get('username'))
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }
      if (/\/games\/\d+\/sgf$/.test(path)) return route.fulfill({ headers, body: PAST_SGF })
      await route.fulfill({ status: answer ? 200 : 404, headers, json: answer ?? { detail: 'Not found.' } })
    })
    await context.routeWebSocket(/online-go\.com/, (socket) => {
      if (this.isClosed) return void socket.close()
      this.socket = socket
      socket.onMessage((text) => this.hear(JSON.parse(String(text)) as [string, never, number?]))
      this.say('active-bots', BOTS)
    })
  }
  answer(path: string, name: string | null = null): object | null {
    if (path === '/oauth2/token/') return { access_token: 'fresh-token', refresh_token: 'r', expires_in: 3e6 }
    if (path === '/api/v1/ui/config') return { user_jwt: 'jwt', user: { ...ME, anonymous: false } }
    if (path === '/api/v1/ui/overview')
      return {
        active_games: [
          {
            id: 700,
            width: 9,
            height: 9,
            black: { username: ME.username },
            white: { username: FOE.username },
            json: { clock: { current_player: ME.id } },
          },
        ],
      }
    if (path === '/api/v1/players/')
      return { results: [name === ME.username ? ME : { id: FOE.id, username: FOE.username }] }
    if (/^\/api\/v1\/players\/\d+\/challenge\/$/.test(path)) return { challenge: 31, game: 800 }
    if (path === '/api/v1/challenges/') return { challenge: 31, game: 800 }
    if (path === '/api/v1/challenges/61/accept/') return {}
    if (path === '/api/v1/me/challenges/31/') return {}
    if (/^\/api\/v1\/(players\/\d+\/games|games\/901)\/?$/.test(path))
      return path.includes('901') ? PAST.results[0]! : PAST
    return null
  }

  private hear([name, data, id]: [string, Record<string, unknown>, number?]): void {
    this.heard.push([name, data])
    const game = this.games.get(data['game_id'] as number)
    if (name === 'net/ping') this.say('net/pong', { client: data['client'], server: this.now() })
    if (name === 'authenticate') this.reply(id!, data['jwt'] ? { id: ME.id } : null)
    if (name === 'gamelist/query') this.reply(id!, { results: LIVE })
    if (name === 'seek_graph/connect') this.say('seekgraph/global', OFFERS)
    if (name === 'game/connect' && game) this.show(game)
    if (name === 'game/move' && game) {
      const move = data['move'] as string
      this.play(game.id, move === '..' ? [-1, -1] : [move.charCodeAt(0) - 97, move.charCodeAt(1) - 97])
    }
  }
  private reply(id: number, answer: unknown): void {
    this.socket?.send(JSON.stringify([id, answer]))
  }
  say(name: string, data: unknown): void {
    this.socket?.send(JSON.stringify([name, data]))
  }

  // Партии

  private clockOf({ data: { moves, players } }: Game) {
    const [black, white] = [players.black, players.white] as { id: number }[]
    return {
      black_player_id: black!.id,
      white_player_id: white!.id,
      black_time: TIME,
      white_time: { ...TIME, thinking_time: 0 },
      current_player: moves.length % 2 ? white!.id : black!.id,
      last_move: this.now(),
      expiration: this.now() + 270_000,
      start_mode: !moves.length,
    }
  }
  private show(game: Game): void {
    this.say(`game/${game.id}/gamedata`, { ...game.data, clock: this.clockOf(game) })
  }
  /** Ход того, чья очередь. Пас это [-1, -1]. */
  play(id: number, [x, y]: readonly [number, number]): void {
    const game = this.games.get(id)!
    const move: Raw = [x, y, 900]
    game.data.moves = [...game.data.moves, move]
    this.say(`game/${id}/move`, { game_id: id, move, move_number: game.data.moves.length })
    this.say(`game/${id}/clock`, this.clockOf(game))
  }
  /** Меняет партию молча: браузер узнает об этом, когда попросит её заново. */
  change(id: number, more: object): void {
    Object.assign(this.games.get(id)!.data, more)
  }
  tell(id: number, name: string, data: unknown): void {
    this.say(`game/${id}/${name}`, data)
  }
  setPhase(id: number, phase: string, more: object = {}): void {
    this.change(id, { phase, ...more })
    this.tell(id, 'phase', phase)
  }
  /** Счёт принят. */
  finish(id: number, outcome: string, winner: 'black' | 'white', stones = ''): void {
    const { players } = this.games.get(id)!.data
    const more = { outcome, winner: (players[winner] as { id: number }).id }
    this.change(id, { phase: 'finished', removed: stones, ...more })
    this.tell(id, 'removed_stones_accepted', { phase: 'finished', stones, players: {}, ...more })
  }
  startMatch(): void {
    const uuid = this.last('automatch/find_match')!['uuid']
    this.say('automatch/start', { uuid, game_id: 700 })
  }
  /** Соперник согласился на вызов: партия появилась. */
  accept(): void {
    this.games.set(800, newGame(800, 9, 'white'))
    this.show(this.games.get(800)!)
  }
  decline(message: string, code?: string): void {
    const more = code && { rejection_details: { rejection_code: code } }
    this.say('notification', { type: 'gameOfferRejected', game_id: 800, message, ...more })
  }
  last(name: string): Record<string, unknown> | undefined {
    return this.heard.findLast(([heard]) => heard === name)?.[1]
  }
  /** Обрыв связи: пока не вернут, новые соединения тоже закрываются. */
  async cut(): Promise<void> {
    this.isClosed = true
    await this.socket?.close()
  }
  restore(): void {
    this.isClosed = false
  }
}
