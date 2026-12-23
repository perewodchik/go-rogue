export interface NewFeedback {
  text: string
  /** Снимок страницы: data:image/… */
  shot?: string | null
  page?: string
  ctx?: unknown
  name?: string
  face?: string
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
