import type { Routes } from '../http/router.ts'
import type { Services } from '../services.ts'

const MB = 1024 * 1024

export function feedbackRoutes({
  feedback,
  limit,
}: Services): Routes<'GET /api/feedback' | 'POST /api/feedback'> {
  return {
    'GET /api/feedback': async ({ visitor }) => ({ items: await feedback.mine(visitor.keys) }),
    'POST /api/feedback': async ({ visitor, body, ip }) => {
      limit(`say:${ip}`, 12, 600)
      limit(`sayday:${ip}`, 80, 86400)
      const note = await body(12 * MB)
      const { user, guest } = visitor
      // Имя гостя замечанием не меняем.
      const { who, name } = visitor.asPlayer(
        { name: guest?.name || note.name, face: guest?.face ?? note.face },
        limit,
      )
      return { no: await feedback.add(note, { key: who, name, ...(user && { login: user.login }) }) }
    },
  }
}
