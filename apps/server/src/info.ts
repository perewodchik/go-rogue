import { networkAddresses } from './http/origin.ts'
import type { Routes } from './http/router.ts'
import type { Settings } from './settings.ts'

/** Где сервер виден: по этим адресам друг из той же сети откроет партию. */
export function infoRoutes({ port, lan, proxy }: Settings): Routes<'GET /api/info'> {
  return {
    'GET /api/info': () => ({
      app: 'tropa',
      v: 1,
      lan,
      port,
      urls: lan && !proxy ? networkAddresses().map((address) => `http://${address}:${port}/`) : [],
    }),
  }
}
