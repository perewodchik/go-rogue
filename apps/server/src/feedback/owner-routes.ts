// Все замечания: хозяину сайта в «Разработке» и его скрипту, у которого есть ключ.
import { cleanText } from '../clean.ts'
import { need } from '../fault.ts'
import type { Call, Routes } from '../http/router.ts'
import type { Services } from '../services.ts'
import { PLAIN_REPLY, readWords } from './remarks.ts'

const KB = 1024
type OwnerEndpoint =
  | 'GET /api/remarks'
  | 'GET /api/remarks/more'
  | 'POST /api/remarks/mark'
  | 'POST /api/remarks/edit'
  | 'POST /api/remarks/key'

export function remarkRoutes({ feedback, admins }: Services): Routes<OwnerEndpoint> {
  const letIn = ({ visitor, req }: Pick<Call<OwnerEndpoint>, 'visitor' | 'req'>) => {
    const key = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1]
    if (!admins.opensRemarks(key)) visitor.admin()
  }
  return {
    'GET /api/remarks': async (call) => {
      letIn(call)
      return { items: await feedback.list() }
    },
    'GET /api/remarks/more': async (call) => {
      letIn(call)
      const no = Number(call.query.get('no'))
      const more = Number.isSafeInteger(no) ? await feedback.more(no) : null
      need(more, 'none', 404)
      return more
    },
    'POST /api/remarks/mark': async (call) => {
      letIn(call)
      const { no, reply } = await call.body(16 * KB)
      need(Number.isSafeInteger(no) && (reply === null || typeof reply === 'string'), 'type')
      const words = reply === null ? null : cleanText(reply, 2000) || PLAIN_REPLY
      need(await feedback.mark(no as number, words), 'none', 404)
      return {}
    },
    // Чужие слова правит только хозяин, а не скрипт с ключом.
    'POST /api/remarks/edit': async (call) => {
      call.visitor.admin()
      const { no, text } = await call.body(16 * KB)
      need(Number.isSafeInteger(no), 'type')
      need(await feedback.edit(no as number, readWords(text)), 'none', 404)
      return {}
    },
    // Ключом новый ключ не сделать: только войдя в аккаунт.
    'POST /api/remarks/key': ({ visitor }) => ({ key: admins.makeRemarkKey(visitor.admin().id) }),
  }
}
