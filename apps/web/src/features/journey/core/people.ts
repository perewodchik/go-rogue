// Заходы складываем в людей: по логину, а гостей по браузеру.
// Кто вошёл позже, забирает и то, что делал гостем.
import type { Visit, VisitInfo } from '@tropa/protocol'

export interface Person {
  key: string
  /** Логин, выбранное имя или метка браузера. */
  name: string
  login: string | null
  /** Новые сверху. */
  visits: Visit[]
  steps: number
  first: number
  last: number
}

export function groupPeople(visits: readonly Visit[]): Person[] {
  const owners = new Map<string, string>()
  // Старые заходы идут последними: браузер остаётся за тем, кто вошёл в нём позже.
  for (const { device, login } of [...visits].reverse()) if (login) owners.set(device, login)
  const people = new Map<string, Visit[]>()
  for (const visit of visits) {
    const login = visit.login ?? owners.get(visit.device)
    const key = login ? `login:${login}` : `device:${visit.device}`
    people.set(key, [...(people.get(key) ?? []), visit])
  }
  return [...people].map(([key, list]) => {
    const login = key.startsWith('login:') ? key.slice(6) : null
    const chosen = list.map(({ info }) => info['name']).find(Boolean)
    return {
      key,
      login,
      name: login ?? (chosen ? String(chosen) : `Гость ${list[0]!.device.slice(0, 5)}`),
      visits: list,
      steps: list.reduce((sum, { steps }) => sum + steps, 0),
      first: Math.min(...list.map(({ started }) => started)),
      last: Math.max(...list.map(({ seen }) => seen)),
    }
  })
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/YaBrowser/, 'Яндекс'],
  [/OPR\//, 'Opera'],
  [/Firefox/, 'Firefox'],
  [/Chrome/, 'Chrome'],
  [/Safari/, 'Safari'],
]
const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPad/, 'iOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS/, 'macOS'],
  [/Linux/, 'Linux'],
]
const find = (list: [RegExp, string][], text: string) => list.find(([shape]) => shape.test(text))?.[1]

const DEVICES: Record<string, string> = { phone: 'телефон', tablet: 'планшет', computer: 'компьютер' }

/** Экран в настоящих пикселях, а в скобках то, что видит страница. */
function screenWords({ screen, ratio }: VisitInfo): string {
  const sides = String(screen ?? '').split('×')
  if (sides.length < 2) return ''
  const real = sides.map((side) => Math.round(Number(side) * Number(ratio ?? 1))).join('×')
  return ratio === 1 ? `экран ${real}` : `экран ${real} (${screen}, плотность ${ratio})`
}

/** С чего зашли, коротко. */
export function deviceWords({ info }: Visit): string {
  const agent = String(info['browser'] ?? '')
  const { model, system } = info
  return [
    [DEVICES[String(info['device'])], model].filter(Boolean).join(' '),
    [find(BROWSERS, agent), system || find(SYSTEMS, agent)].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Откуда и с чего зашли, одной строкой. */
export function visitWords(visit: Visit): string {
  const { ip, info } = visit
  const { country, size, lang, from, app } = info
  return [
    ip,
    country,
    deviceWords(visit),
    screenWords(info),
    size && `окно ${size}`,
    lang,
    from && `пришёл с ${from}`,
    app && 'как приложение',
  ]
    .filter(Boolean)
    .join(' · ')
}
