// Незаконченные партии с персонажами: с них начинаются снимки и сценарии.
import { progressAt } from './states.ts'

type Color = 'B' | 'W'
interface OpenMove {
  c: Color
  p: string | null
  w?: number
  drop?: number
}
export interface UnfinishedGame {
  id: string
  ho: number
  log: OpenMove[]
  help: Record<string, number> | null
  D: object
}

const DISTRICT = { tea: { scene: 'tea', theme: 'tea' }, market: { scene: 'market', theme: 'market' } }
/** Ходы по очереди: чёрные, белые. */
const moves = (text: string, first: Color = 'B'): OpenMove[] =>
  text.split(' ').map((p, i) => {
    const second = first === 'B' ? 'W' : 'B'
    return { c: i % 2 ? second : first, p: p === '-' ? null : p }
  })
const OPENING = moves('ee gc cc cg gg ge fe fd')

export const OPEN = {
  nao1: {
    id: 'nao1',
    ho: 0,
    log: OPENING,
    help: { tea: 2, sand: 0, fan: 3 },
    D: { id: 'nao1', foe: 'nao', komi: 0.5, ...DISTRICT.tea, t: 'Первая встреча' },
  },
  'mika-first': {
    id: 'mika-first',
    ho: 0,
    log: OPENING,
    help: { tea: 3, sand: 1 },
    D: { id: 'mika-first', foe: 'mika', first: true, ...DISTRICT.tea, t: 'Кто первым снимет камень' },
  },
  goro: {
    id: 'goro',
    ho: 0,
    log: OPENING,
    help: null,
    D: { id: 'goro', foe: 'goro', komi: 0.5, boss: true, ...DISTRICT.tea, t: 'Подпись Горо' },
  },
  'pos-0': {
    id: 'pos-0',
    ho: 0,
    log: moves('gc cc ge', 'W'),
    help: { tea: 3, sand: 3, fan: 3 },
    D: {
      id: 'pos-0',
      foe: 'toma',
      komi: 6.5,
      ...DISTRICT.tea,
      t: 'Белый камень сбоку',
      pos: {
        side: 'B',
        turn: 'W',
        goal: 'Доиграть и посчитать самому',
        black: ['ec', 'ee'],
        white: ['eg'],
      },
    },
  },
  free: {
    id: 'free',
    ho: 2,
    log: moves('cf fc hc', 'W'),
    help: { tea: 3, sand: 3, fan: 3 },
    D: { id: 'free', foe: 'fumi', n: 13, komi: 0.5, free: true, color: 'B', handicap: 2, ...DISTRICT.market },
  },
} satisfies Record<string, UnfinishedGame>

/** Белые только что взяли ко на dd: сразу взять обратно на ed нельзя. */
export const KO: UnfinishedGame = { ...OPEN.nao1, log: moves('cd ec dc ee de fd ed dd') }

/** Угол aa окружён белыми: у чёрного камня там не будет дыханий. */
export const NO_BREATH: UnfinishedGame = { ...OPEN.nao1, log: moves('ee ab cc ba') }

/** Чёрные могли снять четыре камня на eh, а сходили в угол и сами потеряли четыре. */
export const BLUNDER: UnfinishedGame = {
  ...OPEN.nao1,
  log: moves('fd ed fe ee ff ef fg eg dd cd de ce df cf dg cg ec dc ia dh').map((move) =>
    move.p === 'ia' ? { ...move, w: 0.2, drop: 0.5 } : move,
  ),
}

const ROWS = 'abcdefghi'
/** Доска поделена, белые только что спасовали, в белой территории мёртвый чёрный камень. */
export function finished(won: boolean): UnfinishedGame {
  const [mine, theirs] = won ? ['e', 'f'] : ['c', 'e']
  const walls = [...ROWS].flatMap((row): OpenMove[] => [
    { c: 'B', p: `${mine}${row}` },
    { c: 'W', p: `${theirs}${row}` },
  ])
  const guards = ['gc', 'hb', 'hd'].map((p): OpenMove => ({ c: 'W', p }))
  const log = [...walls, ...guards, ...moves('hc -')]
  return { ...OPEN.nao1, log }
}

/** Партия в том виде, в котором она лежит в прогрессе. */
export const savedGame = ({ D, ho, log, help }: UnfinishedGame) => ({ D, ho, log, help })

/** Прогресс, в котором ждёт только эта партия. */
export const stateWith = (game: UnfinishedGame, beat: object = {}, steps = 10) => {
  const state = progressAt(steps, 1)
  return { ...state, beat: { ...state.beat, ...beat }, open: { [game.id]: savedGame(game) } }
}

/** Кнопка «Продолжить партию» в колонке тропы. */
export const RESUME = /Продолжить партию|Resume game|继续对局/
