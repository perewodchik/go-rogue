// Запрос к API: проверить, откуда он, узнать, кто пришёл, и передать обработчику раздела.
import type { Endpoint } from '@tropa/protocol'
import { authRoutes, profileRoutes } from './accounts/routes.ts'
import { Visitor } from './accounts/visitor.ts'
import { adviceRoutes } from './advice/routes.ts'
import { remarkRoutes } from './feedback/owner-routes.ts'
import { feedbackRoutes } from './feedback/routes.ts'
import { foxRoutes } from './fox/routes.ts'
import { gameRoutes } from './games/routes.ts'
import { sendJson } from './http/messages.ts'
import type { Request } from './http/request.ts'
import { checkSameSite, findRoute, readBody, type Routes } from './http/router.ts'
import { journeyRoutes } from './journey/routes.ts'
import { ogsRoutes } from './ogs/routes.ts'
import { infoRoutes } from './info.ts'
import type { Services } from './services.ts'
import type { Settings } from './settings.ts'

export function createApi(services: Services, settings: Settings) {
  const routes: Routes<Endpoint> = {
    ...infoRoutes(settings),
    ...authRoutes(services),
    ...profileRoutes(services),
    ...gameRoutes(services),
    ...feedbackRoutes(services),
    ...remarkRoutes(services),
    ...journeyRoutes(services),
    ...foxRoutes(services),
    ...ogsRoutes(services),
    ...adviceRoutes(services),
  }

  return async (request: Request, path: string): Promise<void> => {
    const { req, res, ip, site } = request
    const method = req.method ?? 'GET'
    if (method !== 'GET') checkSameSite(req, site)
    services.limit(`all:${ip}`, 1200, 60)
    const visitor = new Visitor(request, services.accounts, services.guests)
    const { handler, id } = findRoute(routes, method, path)
    const answer = await handler({ ...request, visitor, id, body: readBody(req) })
    if (answer) sendJson(res, 200, answer)
  }
}
