export interface NewFeedback {
  text: string
  /** Снимок страницы: data:image/… */
  shot?: string | null
  page?: string
  ctx?: unknown
  name?: string
  face?: string
}
/** Замечание, каким его видит хозяин сайта. */
export interface Remark extends FeedbackItem {
  /** Кто написал: логин или имя гостя. */
  by: string
}
/** Что тяжело отдавать списком: снимок и состояние страницы. */
export interface RemarkMore {
  /** data:image/… */
  shot: string | null
  ctx: unknown
}
export interface FeedbackItem {
  no: number
  text: string
  at: number
  page: string
  done: boolean
  reply: string
  shot: boolean
}
