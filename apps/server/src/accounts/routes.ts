import type { Endpoint } from '@tropa/protocol'
import { Fault } from '../fault.ts'
import type { Request } from '../http/request.ts'
import type { Routes } from '../http/router.ts'
import type { Services } from '../services.ts'
import { showState, showUser, type UserRow } from './accounts.ts'
import { progressOf } from './progress.ts'
import { guestKey, userKey } from './player.ts'
import { type Visitor } from './visitor.ts'

type AuthEndpoint = Exclude<Extract<Endpoint, `POST /api/auth/${string}`>, 'POST /api/auth/admin'>
type ProfileEndpoint =
  'GET /api/me' | 'PATCH /api/me' | 'PUT /api/state' | 'GET /api/export' | 'POST /api/auth/admin'

const KB = 1024
const MB = 1024 * KB

/** Гость стал человеком с аккаунтом: партии и замечания переходят к нему. */
async function moveGuest(
  { visitor }: Pick<Request, 'res'> & { visitor: Visitor },
  user: UserRow,
  services: Services,
) {
  const { guest } = visitor
  if (!guest) return
  const from = guestKey(guest.id)
  services.store.transaction(() => services.owners.adopt(from, user))
  await services.feedback.reassign(from, { key: userKey(user.id), name: user.name, login: user.login })
  visitor.forgetGuest()
}

export function authRoutes(services: Services): Routes<AuthEndpoint> {
  const { store, accounts, owners, feedback, journeys, limit } = services
  const progress = progressOf(services)
  return {
    'POST /api/auth/register': async (call) => {
      const form = await call.body(3 * MB)
      limit(`reg:${call.ip}`, 12, 3600)
      const { user, key } = await accounts.register(form)
      await moveGuest(call, user, services)
      const rev = form.state ? progress.keep(user.id, form.state) : 0
      call.visitor.enter(key)
      return { me: showUser(user), rev }
    },
    'POST /api/auth/login': async ({ visitor, body, ip }) => {
      const { user, key } = await accounts.login(await body(8 * KB), ip)
      if (visitor.session) accounts.closeSession(visitor.session.hash)
      visitor.enter(key)
      return { me: showUser(user), ...showState(user) }
    },
    'POST /api/auth/logout': async ({ visitor, body }) => {
      const { all } = await body(KB)
      const { session } = visitor
      if (session && all) accounts.closeAllSessions(session.user.id)
      else if (session) accounts.closeSession(session.hash)
      visitor.leave()
      return {}
    },
    // Остальные устройства выходят, это остаётся.
    'POST /api/auth/password': async ({ visitor, body, ip }) => {
      const user = visitor.member()
      const form = await body(8 * KB)
      await accounts.confirm(user, form.old, ip)
      await accounts.setPassword(user, form.new)
      visitor.enter(accounts.openSession(user.id))
      return {}
    },
    'POST /api/auth/delete': async ({ visitor, body, ip }) => {
      const user = visitor.member()
      await accounts.confirm(user, (await body(8 * KB)).password, ip)
      const who = userKey(user.id)
      store.transaction(() => {
        owners.forget(who)
        accounts.remove(user.id)
      })
      await feedback.reassign(who, { key: 'x', name: '' })
      await journeys.forget(user.login)
      visitor.leave()
      return {}
    },
    'POST /api/auth/claim': async (call) => {
      const user = call.visitor.member()
      await call.body(KB)
      await moveGuest(call, user, services)
      return {}
    },
  }
}

export function profileRoutes(services: Services): Routes<ProfileEndpoint> {
  const { accounts, admins, owners, history, feedback, limit } = services
  const progress = progressOf(services)
  return {
    'GET /api/me': ({ visitor }) => {
      const { user, guest } = visitor
      visitor.stayLogged()
      return {
        me: user && showUser(user),
        guest: guest && { name: guest.name, face: guest.face },
        ...(user ? showState(user) : { state: null, rev: 0 }),
      }
    },
    'PATCH /api/me': async ({ visitor, body }) => {
      const user = visitor.member()
      const changed = accounts.edit(user, await body(4 * KB))
      if (changed.name !== user.name || changed.face !== user.face) owners.rename(changed)
      return { me: showUser(changed) }
    },
    'PUT /api/state': async ({ visitor, body }) => {
      const { id } = visitor.member()
      limit(`state:${id}`, 90, 60)
      const { state, rev } = await body(3 * MB)
      return { rev: progress.replace(id, state, rev) }
    },
    'POST /api/auth/admin': async ({ visitor, body, ip }) => {
      const { id } = visitor.member()
      limit(`admin:${ip}`, 10, 3600)
      admins.claim(id, (await body(KB)).key)
      return { me: showUser(accounts.byId(id)!) }
    },
    'GET /api/export': async ({ visitor }) => {
      const { user, owner } = visitor
      if (!owner) throw new Fault('auth', 401)
      limit(`export:${owner}`, 10, 600)
      return {
        account: user && showUser(user),
        progress: user && showState(user).state,
        games: history.everything(owner),
        notes: await feedback.mine([owner]),
      }
    },
  }
}
