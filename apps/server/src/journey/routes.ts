import { need } from '../fault.ts'
import type { Routes } from '../http/router.ts'
import type { Services } from '../services.ts'
import { readSteps } from './steps.ts'

const KB = 1024
const MOST_AT_ONCE = 40

/** Столько заходов сервер показывает, столько за раз и стирает. */
const MOST_TO_REMOVE = 1000

type JourneyEndpoint =
  'POST /api/journey' | 'GET /api/journey/visits' | 'GET /api/journey/steps' | 'POST /api/journey/remove'

export function journeyRoutes({ journeys, limit }: Services): Routes<JourneyEndpoint> {
  return {
    'POST /api/journey': async ({ visitor, body, ip, req }) => {
      limit(`journey:${ip}`, 240, 60)
      const batch = readSteps(await body(256 * KB))
      // Страну по адресу подсказывает облако.
      const country = req.headers['x-vercel-ip-country']
      const info = { ...batch.info, ...(typeof country === 'string' && { country: country.slice(0, 2) }) }
      const { owner, user } = visitor
      await journeys.add({ ...batch, info }, { who: owner, login: user?.login ?? null, ip })
      return {}
    },
    'GET /api/journey/visits': async ({ visitor }) => {
      visitor.admin()
      return { visits: await journeys.visits() }
    },
    'GET /api/journey/steps': async ({ visitor, query }) => {
      visitor.admin()
      const visits = (query.get('visits') ?? '').split(',').filter(Boolean)
      return { visits: await journeys.steps(visits.slice(0, MOST_AT_ONCE)) }
    },
    'POST /api/journey/remove': async ({ visitor, body }) => {
      visitor.admin()
      const { visits } = await body(64 * KB)
      need(Array.isArray(visits) && visits.length > 0 && visits.length <= MOST_TO_REMOVE, 'type')
      need(
        visits.every((id): id is string => typeof id === 'string'),
        'type',
      )
      await journeys.drop(visits)
      return {}
    },
  }
}
