// Сайт OGS: вход и запросы от имени вошедшего. Так же с ним говорит его собственная страница:
// github.com/online-go/online-go.com, src/views/SignIn/SignIn.tsx и src/lib/requests.ts.
import type { OgsAccount, OgsAnswer, OgsAsk, OgsLogin } from '@tropa/protocol'
import { Fault, need } from '../fault.ts'

const TIMEOUT = 15e3
/** Если OGS просит подождать и не говорит сколько. */
const PAUSE = 60

/** Вход на OGS. У нас он не хранится: лежит в cookie браузера. */
export interface OgsPass {
  session: string
  csrf: string
}
interface Heard {
  status: number
  answer: Record<string, unknown> | null
  pass: OgsPass
  wait: number
}
const NOBODY: OgsPass = { session: '', csrf: '' }

export class OgsSite {
  private readonly site: string

  constructor(site: string) {
    this.site = site
  }

  async enter({ name, password }: OgsLogin): Promise<{ pass: OgsPass; user: OgsAccount }> {
    // Первый запрос выдаёт метку, без которой OGS не принимает отправленное.
    const { pass: first } = await this.call('GET', '/api/v1/ui/config', NOBODY)
    const { status, answer, pass, wait } = await this.call('POST', '/api/v0/login', first, {
      username: name,
      password,
    })
    need(status !== 429, 'slow', 429, { wait })
    need(status < 500, 'ogs_silent', 502)
    // Не JSON: ответил не OGS, а защита перед ним.
    need(answer && answer['error_code'] !== 'banned', 'ogs_refused', 403)
    need(!('redirect' in answer), 'ogs_other', 403)
    need(status < 400, 'login_bad', 403)
    const user = readUser(answer['user'])
    need(user && pass.session, 'ogs_refused', 403)
    return { pass, user }
  }

  async ask({ method, path, body }: OgsAsk, known: OgsPass): Promise<OgsAnswer & { pass: OgsPass }> {
    const { status, answer, pass } = await this.call(method, `/api/v1/${path}`, known, body)
    if (path !== 'ui/config' || !answer) return { status, answer, pass }
    // Там ещё много всего, странице нужен только ключ соединения.
    return { status, answer: { user_jwt: answer['user_jwt'], user: answer['user'] }, pass }
  }

  /** Закрывает вход и на самом OGS. */
  async leave(pass: OgsPass): Promise<void> {
    await this.call('GET', '/api/v0/logout', pass)
  }

  private async call(method: string, path: string, known: OgsPass, body?: object): Promise<Heard> {
    const { session, csrf } = known
    try {
      const response = await fetch(this.site + path, {
        method,
        headers: {
          Accept: 'application/json',
          Referer: `${this.site}/`,
          ...(csrf && { 'X-CSRFToken': csrf }),
          ...(session && { Cookie: `sessionid=${session}; csrftoken=${csrf}` }),
          ...(body && { 'Content-Type': 'application/json' }),
        },
        ...(body && { body: JSON.stringify(body) }),
        // Пароль не должен уйти по чужому адресу.
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT),
      })
      const answer = (await response.json().catch(() => null)) as Heard['answer']
      const wait = Number(response.headers.get('retry-after')) || PAUSE
      return { status: response.status, answer, pass: readPass(response, known), wait }
    } catch {
      // Что именно случилось, не пишем никуда: рядом был пароль.
      throw new Fault('ogs_silent', 502)
    }
  }
}

function readPass({ headers }: Response, known: OgsPass): OgsPass {
  const find = (name: string) =>
    headers
      .getSetCookie()
      .map((one) => new RegExp(`^${name}=([\\w-]+)`).exec(one)?.[1])
      .find(Boolean)
  return { session: find('sessionid') ?? known.session, csrf: find('csrftoken') ?? known.csrf }
}
function readUser(value: unknown): OgsAccount | null {
  const { id, username, ranking, anonymous } = (value ?? {}) as Partial<OgsAccount & { anonymous: boolean }>
  if (typeof id !== 'number' || typeof username !== 'string' || anonymous) return null
  return { id, username, ranking: Number(ranking) || 0 }
}
