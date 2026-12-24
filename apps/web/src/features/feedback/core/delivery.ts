// Отправка: замечание сначала ложится в браузер, потом уходит. Не ушло: ждёт и пробует снова.
import { i18n } from '@tropa/i18n'
import { isOnline } from '../../../model/index.ts'
import { pageErrors, request, ServerError } from '../../../platform/index.ts'
import { addNote, dropNote, keepSentShot, waitingNotes } from './box.ts'
import { describeScreen, hideMe, pageOf } from './context.ts'
import { takeDraft } from './draft.ts'
import { burnMarks, frameOf } from './marks.ts'
import type { Note } from './types.ts'

/** Сколько ждём сервер, прежде чем сказать «отправим позже». */
const PATIENCE = 6000
const LEAST_PAUSE = 5
const PAUSE = 60

let line: Promise<Map<number, number>> = Promise.resolve(new Map())
let later: ReturnType<typeof setTimeout> | undefined

async function post({ text, shot, page, ctx }: Note): Promise<number> {
  const words = text.length > 1 ? text : `${text} ${i18n.now.t('Снимок без текста')}`.trim()
  try {
    return (await request('POST /api/feedback', { text: words, shot, page, ctx })).no
  } catch (error) {
    const code = error instanceof ServerError ? error.code : ''
    if (!shot || !['shot_bad', 'shot_big', 'big'].includes(code)) throw error
    // Снимок не подошёл: текст всё равно важнее.
    const bare = { text: words, shot: null, page, ctx: { ...ctx, noShot: code } }
    return (await request('POST /api/feedback', bare)).no
  }
}
/** Отвечает, какой номер на сервере получило каждое. */
async function sendAll(): Promise<Map<number, number>> {
  const sent = new Map<number, number>()
  if (!isOnline()) return sent
  clearTimeout(later)
  for (const note of await waitingNotes())
    try {
      const no = await post(note)
      sent.set(note.no, no)
      await dropNote(note.no)
      if (note.shot) await keepSentShot(no, note.shot)
    } catch (error) {
      const wait = (error instanceof ServerError && error.body.wait) || PAUSE
      later = setTimeout(() => void flush(), Math.max(LEAST_PAUSE, wait) * 1000)
      break
    }
  return sent
}
/** По одному и по порядку, даже если открыто несколько вкладок. */
export function flush(): Promise<Map<number, number>> {
  const alone = () => (navigator.locks ? navigator.locks.request('tropa-feedback', sendAll) : sendAll())
  line = line.then(alone).catch(() => new Map<number, number>())
  return line
}

/** Записывает черновик. Отвечает номером или null, если отправим позже. */
export async function sendDraft(): Promise<number | null> {
  const { text, shot, marks } = takeDraft()
  const hide = hideMe()
  const ctx = {
    ...(shot?.ctx ?? describeScreen()),
    errors: pageErrors().map((error) => ({ ...error, msg: hide(error.msg) })),
    ...(shot && {
      shot: { w: shot.w, h: shot.h, ms: shot.ms, how: shot.how },
      marks: marks.map((mark, i) => {
        const [x, y, right, bottom] = frameOf(mark, 1).map(Math.round) as [number, number, number, number]
        return { no: i + 1, x, y, w: right - x, h: bottom - y, on: mark.on, point: mark.point }
      }),
    }),
  }
  const picture = shot && (await burnMarks(shot, marks))
  const no = await addNote({ text: text.trim(), page: pageOf(ctx), ctx, shot: picture, at: Date.now() })
  if (!isOnline()) return no
  const patience = new Promise<null>((resolve) => setTimeout(() => resolve(null), PATIENCE))
  return (await Promise.race([flush(), patience]))?.get(no) ?? null
}
