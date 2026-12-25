// Номера сообщений и служб Fox. Публичного описания у протокола нет: номера сверены с записью живого сеанса.

/** Входной сервер. */
export const ENTRY = { login: 2000, loggedIn: 2005, servers: 3000, serverList: 3005, services: 3010 } as const
/** Все сообщения игрового сервера едут внутри этого. */
export const LETTER = 26200

export const SERVICE = { gate: 20001, halls: 30006, game: 31000 } as const
/** Служба gate. */
export const GATE = { login: 1, beat: 5, kicked: 100 } as const
/** Служба halls: залы и поиск соперника. */
export const HALLS = {
  login: 100008,
  beat: 100010,
  /** Не осталось ли начатой партии. */
  unfinished: 100115,
  search: 100130,
  searchTimeout: 100132,
  cancel: 100139,
  entered: 100140,
  cancelled: 100141,
  people: 100145,
  list: 100150,
} as const
/** Служба game: партия. */
export const GAME = {
  ready: 105,
  start: 107,
  clock: 108,
  clockAgain: 109,
  beat: 200,
  move: 201,
  moved: 203,
  pass: 204,
  passed: 206,
  undo: 207,
  undoAsked: 209,
  undoReply: 210,
  undoReplied: 212,
  undone: 213,
  paused: 218,
  resumed: 219,
  undoneOne: 226,
  count: 301,
  counted: 303,
  answer: 304,
  answered: 306,
  resign: 311,
  draw: 313,
  drawAsked: 315,
  drawReply: 316,
  drawReplied: 318,
  end: 402,
  result: 403,
  endOld: 405,
  snapshot: 501,
  gone: 503,
  back: 504,
} as const
/** Fox и мы видим на доске разное: надо спросить партию целиком. */
export const OUT_OF_STEP = 109036
export const WRONG_PASSWORD = 111231

/** Версия их клиента, без неё вход закрыт. */
export const CLIENT_VERSION = 11509231
