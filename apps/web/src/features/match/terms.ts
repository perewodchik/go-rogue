// Об условиях партии: с кем, на какой доске, до чего играют.
import { type District, districts, type PersonId, positions } from '@tropa/content'
import type { Color, Counting, Point } from '@tropa/go'
import { currentDistrict, findStep, getSaved, type OpenGame, openGame } from '../../model/index.ts'
import type { Activity, FreeTerms, StartPosition } from '../../nav/index.ts'

/** Условия в том виде, в котором они лежат в прогрессе. Менять имена нельзя. */
interface StoredTerms {
  id: string
  foe: PersonId
  scene: string
  theme: District['id']
  n?: number
  komi?: number
  first?: boolean
  boss?: boolean
  free?: boolean
  pos?: StartPosition
  t?: string
  color?: Color
  handicap?: number
  counting?: Counting
}

export interface Terms {
  /** Шаг тропы, pos-3 или free: под этим именем лежит счёт с соперником. */
  id: string
  /** Под каким именем партия ждёт продолжения. Свободные ждут каждая отдельно: free-mb3k2. */
  seat: string
  rival: PersonId
  size: number
  /** Коми без форы. */
  komi: number
  counting: Counting
  color: Color
  /** Фора, о которой договорились в свободной партии. На тропе её назначает авто-фора. */
  handicap: number
  /** Играют до первого снятого камня. */
  first: boolean
  /** Хозяин доски: нужны две победы, помощи нет. */
  boss: boolean
  free: boolean
  start: StartPosition | null
  district: Pick<District, 'id' | 'scene'>
  stored: StoredTerms
  /** Симуляция в «Разработке»: не пишет в прогресс и историю партий. */
  simulated?: boolean
  onDone?: (again: boolean) => void
  /** Симуляция игры с человеком: как его зовут. Ходит за него персонаж. */
  foeName?: string
}

export const DEFAULT_KOMI = 6.5
const FREE = 'free'

function readTerms(stored: StoredTerms): Terms {
  const { id, foe, pos, scene, theme } = stored
  return {
    id: stored.free ? FREE : id,
    seat: id,
    rival: foe,
    size: stored.n || 9,
    komi: stored.komi ?? DEFAULT_KOMI,
    counting: stored.counting ?? 'area',
    color: pos?.side ?? stored.color ?? 'B',
    handicap: stored.handicap || 0,
    first: !!stored.first,
    boss: !!stored.boss,
    free: !!stored.free,
    start: pos ?? null,
    district: { id: theme, scene },
    stored,
  }
}

function duelTerms(id: string): Terms | null {
  const step = findStep(id)
  if (step?.kind !== 'duel') return null
  const { rival, title, komi, size, first, boss, district } = step
  return readTerms({
    id,
    foe: rival,
    scene: district.scene,
    theme: district.id,
    t: title,
    ...(komi !== undefined && { komi }),
    ...(size && { n: size }),
    ...(first && { first }),
    ...(boss && { boss }),
  })
}

/** Рынок делят его хозяева: первые позиции с Томой, последние с Фуми. В храме пока играет она же. */
function localRival(index: number): PersonId {
  const { stage } = positions[index]!
  if (stage > 1) return 'fumi'
  const local = positions.filter((position) => position.stage === stage)
  return local.indexOf(positions[index]!) * 2 < local.length ? 'toma' : 'fumi'
}

function positionTerms(index: number): Terms | null {
  const position = positions[index]
  if (!position) return null
  const own = districts.find((district) => district.stage === position.stage)
  const { id: theme, scene } = own ?? currentDistrict(getSaved())
  return readTerms({
    id: `pos-${index}`,
    foe: localRival(index),
    komi: DEFAULT_KOMI,
    scene,
    theme,
    pos: position,
    t: position.title,
  })
}

function freeTerms(asked: FreeTerms): Terms {
  const { rival, size, start, district, color, handicap, komi, counting } = asked
  const home = districts.find(({ id }) => id === district) ?? currentDistrict(getSaved())
  return readTerms({
    id: `${FREE}-${Date.now().toString(36)}`,
    foe: rival,
    n: size,
    komi: komi ?? (handicap ? 0.5 : DEFAULT_KOMI),
    scene: home.scene,
    theme: home.id,
    free: true,
    ...(start && { pos: start }),
    ...(color && { color }),
    ...(counting && { counting }),
    ...(handicap !== undefined && { handicap }),
  })
}

export interface Seat {
  terms: Terms
  /** Партия, которую оставили на середине. */
  saved: OpenGame | null
}
/** Кто садится за доску и с какого места. null: играть не с кем. */
export function seatOf(activity: Activity): Seat | null {
  const continued = (terms: Terms | null): Seat | null =>
    terms && { terms, saved: openGame(getSaved(), terms.id) }
  switch (activity.kind) {
    case 'step':
      return continued(duelTerms(activity.step))
    case 'position':
      return continued(positionTerms(activity.index))
    case 'free':
      return { terms: freeTerms(activity.terms), saved: null }
    case 'resume': {
      const saved = openGame(getSaved(), activity.game)
      if (!saved) return null
      return (
        continued(duelTerms(activity.game)) ?? { terms: readTerms(saved.D as unknown as StoredTerms), saved }
      )
    }
    default:
      return null
  }
}

/** Ещё одна партия на тех же условиях. */
export function rematch({ id, rival, size, stored, start, district }: Terms): Activity {
  const { komi, color, handicap, counting } = stored
  if (stored.free) {
    const terms: FreeTerms = { rival, size, komi, color, handicap, counting, start: start ?? undefined }
    return { kind: 'free', terms: { ...terms, district: district.id } }
  }
  return start ? { kind: 'position', index: positionIndex(id)! } : { kind: 'step', step: id }
}
/** Место за столом для симуляции в «Разработке»: настоящая партия без записи в прогресс. */
export function simSeat(
  options: FreeTerms & Pick<Terms, 'onDone' | 'foeName'> & { log?: { c: Color; p: Point | null }[] },
): Seat {
  const { log, onDone, foeName, ...rest } = options
  const terms: Terms = {
    ...freeTerms(rest),
    simulated: true,
    ...(onDone && { onDone }),
    ...(foeName && { foeName }),
  }
  if (!log?.length) return { terms, saved: null }
  return {
    terms,
    saved: {
      D: { ...terms.stored },
      ho: terms.handicap,
      log: log.map((move) => ({ ...move })),
      help: { tea: 3, sand: 3, fan: 3 },
    },
  }
}

/** Номер позиции из справочника: pos-3. */
export function positionIndex(id: string): number | null {
  const found = /^pos-(\d+)$/.exec(id)
  return found && Number(found[1])
}
