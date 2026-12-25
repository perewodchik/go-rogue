// OGS через наш сервер: вход паролем и запросы, для которых нужен вход. Партию страница ведёт сама.

export interface OgsLogin {
  name: string
  password: string
}
export interface OgsAccount {
  id: number
  username: string
  ranking: number
}
/** Запрос к OGS от имени того, кто вошёл. path без /api/v1/. */
export interface OgsAsk {
  method: 'GET' | 'POST' | 'DELETE'
  path: string
  body?: object
}
/** Что ответил OGS, как есть. */
export interface OgsAnswer {
  status: number
  answer: unknown
}
