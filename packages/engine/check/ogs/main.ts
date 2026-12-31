// npm run rank:ogs [-- партий доска,доска кто,кто]: сколько кю у наших ботов по меркам OGS.
// Они играют с ботами OGS, чья программа открыта, и с соседями по тропе. Партии с записью копятся
// в .work/ogs/games.jsonl, прерванный замер продолжается. С нулём партий только пересчитывает итог.
// Итог ложится в apps/web/src/features/bots/measured, его показывает «Разработка», вкладка «Боты».
import { fork, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import type { StyleId } from '../../src/index.ts'
import { type Answer, type Question, startKatago, WORK } from '../katago.ts'
import { fit, type Known, rankOf } from './fit.ts'
import { KOMI, play, type Played, type Task } from './play.ts'
import { anchorIds, ANCHORS, GNUGO, HUMAN, type PlayerId, printOf, RIVALS } from './players.ts'

const LOG = resolve(WORK, 'ogs/games.jsonl')
const RATINGS = resolve(WORK, 'ogs/ratings.json')
const OUT = resolve(import.meta.dirname, '../../../../apps/web/src/features/bots/measured')
const WORKERS = Math.max(1, Number(process.env.STRENGTH_WORKERS) || availableParallelism() - 6)
/** Сколько минут начинать новые партии. Начатые доигрываются, итог пишется как обычно. */
const MINUTES = Number(process.env.STRENGTH_MINUTES) || Infinity
/** До Кэя: дальше соперники сильнее, а партии намного дольше. */
const LADDER: StyleId[] = ['mika', 'goro', 'toma', 'fumi', 'enso', 'zheng', 'kei']
/** Если за половину партий счёт почти сухой, больше эта пара не расскажет. */
const DRY = 0.05
/** Меньше партий у кого-то из своих: на экран такую доску не кладём. */
const ENOUGH = 8

interface Done extends Task, Played {
  at: number
  /** С какой силой играли. */
  prints: [black: string, white: string]
}
interface Asked extends Question {
  id: number
}
type Pair = readonly [PlayerId, PlayerId]
const hasGnugo = !spawnSync(GNUGO, ['--version']).error

function readLog(): Done[] {
  if (!existsSync(LOG)) return []
  const games = readFileSync(LOG, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Done)
  return games.filter(
    ({ black, white, size, prints }) =>
      prints[0] === printOf(black, size) && prints[1] === printOf(white, size),
  )
}

/** Каждый с каждым ботом OGS и с соседом по тропе. Боты OGS между собой: так видно, сходятся ли они сами. */
function pairsOf(bots: readonly StyleId[]): Pair[] {
  const neighbours = bots.slice(1).map((bot, i): Pair => [bot, bots[i]!])
  const abroad = bots.flatMap((bot) => anchorIds.map((anchor): Pair => [bot, anchor]))
  const own = anchorIds.flatMap((one, i) => anchorIds.slice(i + 1).map((two): Pair => [two, one]))
  // Без GNU Go меряем по остальным, его прежние партии в расчёте остаются.
  return [...neighbours, ...abroad, ...own].filter((pair) => hasGnugo || !pair.includes('gnugo'))
}

const winnerOf = ({ black, white, winner }: Done) => (winner === 'B' ? black : white)
const loserOf = ({ black, white, winner }: Done) => (winner === 'B' ? white : black)

/** Рейтинги на сегодня. Без сети берём прошлые. */
async function readRatings(): Promise<Record<string, Record<string, Known>>> {
  try {
    const anchors = anchorIds.map((id) => [id, ANCHORS[id].ogs] as const)
    const all = [...anchors, ...Object.entries(RIVALS)].map(async ([id, ogs]) => {
      const response = await fetch(`https://online-go.com/termination-api/player/${ogs}`)
      if (!response.ok) throw new Error(`OGS ответил ${response.status}`)
      const { ratings } = (await response.json()) as { ratings: Record<string, Known> }
      // Не все боты играют на всех досках.
      const boards = [9, 13, 19].flatMap((size) => {
        const own = ratings[`${size}x${size}`]
        return own ? [[size, { rating: own.rating, deviation: own.deviation }] as const] : []
      })
      return [id, Object.fromEntries(boards)] as const
    })
    const ratings = Object.fromEntries(await Promise.all(all))
    writeFileSync(RATINGS, JSON.stringify(ratings))
    return ratings
  } catch (error) {
    if (!existsSync(RATINGS)) throw error
    console.log(`Рейтинги OGS прошлые: ${error}`)
    return JSON.parse(readFileSync(RATINGS, 'utf8'))
  }
}

/** Пары одной доски с уже сыгранными партиями. */
function queueOf(size: number, bots: readonly StyleId[]) {
  const games = readLog().filter((game) => game.size === size)
  return pairsOf(bots).map(([one, two]) => {
    const own = games.filter(({ black, white }) => [one, two].includes(black) && [one, two].includes(white))
    return { size, one, two, planned: own.length, own }
  })
}

async function measure(count: number, sizes: readonly number[], bots: readonly StyleId[]): Promise<void> {
  const judge = startKatago()
  const human = startKatago(HUMAN)
  const trial = Math.ceil(count / 2)
  const queue = sizes.flatMap((size) => queueOf(size, bots))
  const until = Date.now() + MINUTES * 60_000
  const next = (): Task | null => {
    if (Date.now() > until) return null
    // Сначала тот, кто играл меньше: счёт растёт у всех ровно.
    const open = queue.filter(({ planned, own, one }) => {
      const share = own.filter((game) => winnerOf(game) === one).length / own.length
      const isDry = own.length >= trial && (share <= DRY || share >= 1 - DRY)
      return planned < (isDry ? trial : count)
    })
    const pair = open.sort((a, b) => a.planned - b.planned)[0]
    if (!pair) return null
    const isFirst = pair.planned++ % 2 === 0
    return { size: pair.size, black: isFirst ? pair.one : pair.two, white: isFirst ? pair.two : pair.one }
  }
  let played = 0
  const run = (): Promise<void> =>
    new Promise((done, fail) => {
      const child = fork(import.meta.filename, { env: { ...process.env, RANK_WORKER: '1' } })
      const give = () => {
        const task = next()
        if (task) child.send({ task })
        else child.kill()
      }
      child.on('message', (message: { task?: Task; played?: Played } & Asked) => {
        if (!message.played) {
          const ask = message.profile ? human : judge
          return void ask(message).then(
            (answer) => child.connected && child.send({ ...answer, id: message.id }),
          )
        }
        const { task } = message as { task: Task }
        const prints: Done['prints'] = [printOf(task.black, task.size), printOf(task.white, task.size)]
        const game: Done = { ...task, ...message.played, at: Date.now(), prints }
        appendFileSync(LOG, `${JSON.stringify(game)}\n`)
        queue
          .find(
            ({ size, one, two }) =>
              size === task.size && [one, two].includes(task.black) && [one, two].includes(task.white),
          )!
          .own.push(game)
        if (++played % 50 === 0) console.log(`${new Date().toLocaleTimeString('ru')} партий: ${played}`)
        give()
      })
      child.once('error', fail)
      child.once('exit', (code) => (code ? fail(new Error(`Счётчик остановился: ${code}`)) : done()))
      give()
    })
  await Promise.all(Array.from({ length: WORKERS }, run))
}

const kyuText = (rank: number) => (30 - rank).toFixed(1)
const rounded = (rank: number) => Math.round(rank * 10) / 10
const siteRank = ({ rating, deviation }: Known) => ({
  rank: rounded(rankOf(rating)),
  deviation: Math.round(deviation),
})

/** Партия в файле: чёрные, белые, победитель, разница, ходы по две буквы, пас это tt. */
const packed = ({ black, white, winner, margin, moves }: Done) => [
  black,
  white,
  winner,
  margin,
  moves.map((point) => point ?? 'tt').join(''),
]

async function report(): Promise<void> {
  const known = await readRatings()
  const all = readLog()
  mkdirSync(OUT, { recursive: true })
  for (const size of [9, 13, 19]) {
    const games = all.filter((game) => game.size === size)
    const isEnough = LADDER.every(
      (id) => games.filter(({ black, white }) => black === id || white === id).length >= ENOUGH,
    )
    if (!isEnough) {
      console.log(`\n${size}×${size}, партий ${games.length}: мало, на экран не кладём`)
      continue
    }
    const anchors = Object.fromEntries(anchorIds.map((id) => [id, known[id]![size]!]))
    const rated = fit(
      anchors,
      games.map((game) => ({ won: winnerOf(game), lost: loserOf(game) })),
    )
    console.log(`\n${size}×${size}, партий ${games.length}`)
    const strengths = Object.fromEntries(
      rated
        .toSorted((a, b) => a.rating - b.rating)
        .map(({ id, rating, deviation, games }) => {
          const [low, high] = [rankOf(rating - 1.96 * deviation), rankOf(rating + 1.96 * deviation)]
          const before = anchors[id] ? `, на OGS ${kyuText(rankOf(anchors[id].rating))}` : ''
          const span = `от ${kyuText(low)} до ${kyuText(high)}`
          console.log(`${id.padEnd(8)} ${kyuText(rankOf(rating))} кю, ${span}, партий ${games}${before}`)
          return [id, { rank: rounded(rankOf(rating)), low: rounded(low), high: rounded(high) }]
        }),
    )
    const people = new Set(games.flatMap(({ black, white }) => [black, white]))
    const file = {
      // Шведская запись даты это год-месяц-день, и день здесь местный.
      date: new Date(Math.max(...games.map(({ at }) => at))).toLocaleDateString('sv'),
      anchors: Object.fromEntries(
        anchorIds.map((id) => [id, { ogs: ANCHORS[id].ogs, ...siteRank(anchors[id]!) }]),
      ),
      rivals: Object.entries(RIVALS).flatMap(([name, ogs]) => {
        const own = known[name]?.[size]
        return own ? [{ ogs, name, ...siteRank(own) }] : []
      }),
      strengths,
      prints: Object.fromEntries([...people].map((id) => [id, printOf(id, size)])),
      games: games.map(packed),
    }
    writeFileSync(resolve(OUT, `ogs-${size}.json`), `${JSON.stringify(file)}\n`)
  }
}

if (process.env.RANK_WORKER) {
  let last = 0
  const waiting = new Map<number, (answer: Answer) => void>()
  const ask = (question: Omit<Question, 'komi'>) =>
    new Promise<Answer>((done) => {
      waiting.set(++last, done)
      process.send!({ ...question, komi: KOMI, id: last })
    })
  process.on('message', (message: { task?: Task; id?: number } & Answer) => {
    const { task, id } = message
    if (task) return void play(task, ask).then((played) => process.send!({ task, played }))
    waiting.get(id!)?.(message)
    waiting.delete(id!)
  })
} else {
  const [count = '30', sizes = '9,13,19', bots = LADDER.join(',')] = process.argv.slice(2)
  if (Number(count)) await measure(Number(count), sizes.split(',').map(Number), bots.split(',') as StyleId[])
  await report()
  process.exit()
}
