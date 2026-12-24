import type { FreshShot, PageShot } from '../../../platform/index.ts'
import type { ScreenContext } from './context.ts'
import type { Mark } from './marks.ts'

export interface DraftShot extends PageShot {
  /** Что было на экране, когда снимали. */
  ctx: ScreenContext
  /** После перезагрузки страницы неизвестно. */
  find?: FreshShot['find']
}
export interface Draft {
  text: string
  shot: DraftShot | null
  marks: Mark[]
}
export interface Note {
  /** Номер в этом браузере. На сервере будет другой. */
  no: number
  text: string
  page: string
  ctx: object
  /** Картинка целиком: data:image/jpeg. */
  shot: string | null
  at: number
}
