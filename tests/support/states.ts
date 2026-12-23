// Двадцать разных прогрессов: от пустого до законченного второго района.
// Построены по правилам, а не списаны с людей.
import { readFileSync } from 'node:fs'
import { NOW } from './browser.ts'
import { seededRandom } from './random.ts'

const DAY = 864e5
const range = (stage: number, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${stage}.${String(from + i).padStart(2, '0')}`)

/** Порядок шагов тропы. */
export const ROUTE = [
  'st-arrive',
  ...range(0, 1, 3),
  'mika-first',
  ...range(0, 4, 11),
  'mika',
  ...range(0, 12, 14),
  'st-nao',
  ...range(0, 15, 17),
  'nao1',
  ...range(0, 18, 20),
  'goro',
  'st-market',
  ...range(1, 1, 5),
  'toma',
  ...range(1, 6, 12),
  'nao2',
  ...range(1, 13, 18),
  'st-fumi',
  ...range(1, 19, 26),
  'fumi',
]

const SET = {
  theme: 'auto',
  scene: 'auto',
  board: 'kaya',
  stones: 'shell',
  coords: false,
  sound: true,
  light: true,
}

const content = () => {
  const window: { TropaContent?: { pick: Record<string, unknown[]>; book: { t: string; who: string }[] } } =
    {}
  new Function('window', readFileSync('design/concepts/tropa/js/data/content.js', 'utf8'))(window)
  return window.TropaContent!
}

export function progressAt(steps: number, seed: number, options: { skill?: boolean; fix?: number } = {}) {
  const random = seededRandom(seed)
  const { pick, book } = content()
  const walked = ROUTE.slice(0, steps)
  const lessons = walked.filter((id) => /^\d/.test(id))
  const done: Record<string, 1> = Object.fromEntries(walked.map((id) => [id, 1]))
  const drills = lessons.filter((id) => pick[id] && random() < 0.5)
  drills.forEach((id) => (done[`drill-${id}`] = 1))
  if (steps > 22 && random() < 0.7) done['pos-0'] = 1
  const fix = drills.slice(0, options.fix ?? 0).map((lesson) => ({ lesson, i: Math.floor(random() * 3) }))
  const beat = Object.fromEntries(
    walked
      .filter((id) => !/^(\d|st-)/.test(id))
      .map((id) => [id, { w: 2, l: Math.floor(random() * 3), s: 1, h: 0 }]),
  )
  const notes = book.slice(0, Math.floor(steps / 6)).map((note) => note.t)
  const base = {
    hero: { name: 'Вы', face: 'hero-b' },
    done,
    beat,
    notes,
    read: {},
    fix,
    games: [],
    open: {},
    set: SET,
    since: NOW - 40 * DAY,
  }
  if (!options.skill) return { ...base, skill: {} }
  return { ...base, skill: evidence(lessons, pick, random) }
}

const topicsOf = () => {
  const window = { Tropa: {} as { topics?: { id: string; lessons: string[]; drills: string[] }[] } }
  new Function('window', readFileSync('design/concepts/tropa/js/data/topics.js', 'utf8'))(window)
  return window.Tropa.topics!
}

function evidence(lessons: string[], pick: Record<string, unknown[]>, random: () => number) {
  const skill: Record<string, unknown> = { $: { v: 1, read: [] } }
  for (const topic of topicsOf()) {
    const seen = topic.lessons.filter((id) => lessons.includes(id))
    if (!seen.length || random() < 0.15) continue
    const last = NOW - Math.floor(random() * 30) * DAY
    const ok: Record<string, number> = {}
    for (const id of topic.drills.filter((id) => seen.includes(id)))
      pick[id]!.forEach((_, i) => random() < 0.7 && (ok[`${id}/${i}`] = last - i * 1000))
    const mix = Array.from({ length: Math.floor(random() * 4) }, (_, i) => [last + i, +(random() < 0.7)])
    skill[topic.id] = {
      seen: Object.fromEntries(seen.map((id) => [id, last - DAY])),
      ok,
      mix,
      ...(random() < 0.4 && {
        game: [1, 2, 3].map((i) => ({ id: `game${i}`, at: last, ok: +(random() < 0.8) })),
      }),
      last,
      k: Math.floor(random() * 5),
      top: Math.floor(random() * 2),
    }
  }
  return skill
}

export const STATES: { name: string; state: object }[] = [
  ...[0, 1, 2, 3, 5, 8, 13, 18, 24, 30].map((steps, i) => ({
    name: `шагов ${steps}, без доказательств`,
    state: progressAt(steps, 10 + i, { fix: i % 3 }),
  })),
  ...[6, 10, 16, 21, 26, 33, 40, 47, 54, 57].map((steps, i) => ({
    name: `шагов ${steps}, с доказательствами`,
    state: progressAt(steps, 40 + i, { skill: true, fix: (i + 1) % 4 }),
  })),
]
