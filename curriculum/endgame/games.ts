// Комбинаторные игры: сколько стоит место, где ходят оба, и как сложить несколько мест.
//
// Мысль Конвея и Берлекампа, к концу партии её применил Мюллер (Decomposition Search, 1999).
// Игра это ходы чёрных и ходы белых, каждый ведёт в другую игру. Число это готовые очки чёрных.
// Равные игры хранятся один раз, поэтому игра здесь это номер.

interface Form {
  /** Готовые очки. Нет: место ещё не доиграно. */
  number?: number
  left: readonly number[]
  right: readonly number[]
}
const forms: Form[] = []
const numbers = new Map<number, number>()
const names = new Map<string, number>()
const compared = new Map<number, boolean>()
const shifted = new Map<string, number>()

export function numberOf(value: number): number {
  let id = numbers.get(value)
  if (id === undefined) {
    id = forms.push({ number: value, left: [], right: [] }) - 1
    numbers.set(value, id)
  }
  return id
}
export const formOf = (game: number): Form => forms[game]!

/** Игра a не лучше для чёрных, чем b. */
export function atMost(a: number, b: number): boolean {
  if (a === b) return true
  const [one, two] = [forms[a]!, forms[b]!]
  if (one.number !== undefined && two.number !== undefined) return one.number <= two.number
  const key = a * 67108864 + b
  const known = compared.get(key)
  if (known !== undefined) return known
  const result = !leftOf(a).some((own) => atMost(b, own)) && !rightOf(b).some((own) => atMost(own, a))
  compared.set(key, result)
  return result
}
/** Ход на готовой земле стоит очко. Дробь разбираем на соседние. */
function near(value: number, way: -1 | 1): number[] {
  if (Number.isInteger(value)) return value * way < 0 ? [value + way] : []
  let step = 1
  while (!Number.isInteger(value / step)) step /= 2
  return [value + way * step]
}
const leftOf = (game: number) => {
  const { number, left } = forms[game]!
  return number === undefined ? left : near(number, -1).concat(Number.isInteger(number) && number > 0 ? [number - 1] : []).map(numberOf)
}
const rightOf = (game: number) => {
  const { number, right } = forms[game]!
  return number === undefined ? right : near(number, 1).concat(Number.isInteger(number) && number < 0 ? [number + 1] : []).map(numberOf)
}

/** Самое простое число строго между. */
function simplest(low: number, high: number): number {
  if (low < 0 && high > 0) return 0
  if (high <= 0) return -simplest(-high, -low)
  const whole = Math.floor(low) + 1
  if (whole < high) return whole
  for (let step = 0.5; ; step /= 2) {
    const found = (Math.floor(low / step) + 1) * step
    if (found < high) return found
  }
}
const best = (list: readonly number[], isBetter: (a: number, b: number) => boolean) => {
  const own = [...new Set(list)]
  return own.filter((a) => !own.some((b) => a !== b && isBetter(a, b) && !(isBetter(b, a) && a < b)))
}

/** Игра из ходов обоих: лишние ходы убраны, равные игры получают один номер. */
export function gameOf(left: readonly number[], right: readonly number[]): number {
  let [lefts, rights] = [best(left, atMost), best(right, (a, b) => atMost(b, a))]
  const draft = forms.push({ left: lefts, right: rights }) - 1
  for (let isChanged = true; isChanged; ) {
    isChanged = false
    // Ход, на который сопернику выгодно тут же ответить, заменяем тем, что будет после ответа.
    for (const own of lefts) {
      const back = rightOf(own).find((reply) => atMost(reply, draft))
      if (back === undefined) continue
      lefts = best([...lefts.filter((one) => one !== own), ...leftOf(back)], atMost)
      isChanged = true
      break
    }
    if (!isChanged)
      for (const own of rights) {
        const back = leftOf(own).find((reply) => atMost(draft, reply))
        if (back === undefined) continue
        rights = best([...rights.filter((one) => one !== own), ...rightOf(back)], (a, b) => atMost(b, a))
        isChanged = true
        break
      }
  }
  const values = (list: number[]) => list.map((one) => forms[one]!.number)
  const [lows, highs] = [values(lefts), values(rights)]
  if (!lows.includes(undefined) && !highs.includes(undefined)) {
    const [low, high] = [Math.max(...(lows as number[]), -Infinity), Math.min(...(highs as number[]), Infinity)]
    if (low < high) return numberOf(simplest(low, high))
  }
  const name = `${lefts.toSorted((a, b) => a - b).join()}|${rights.toSorted((a, b) => a - b).join()}`
  const known = names.get(name)
  if (known !== undefined) return known
  const id = forms.push({ left: lefts, right: rights }) - 1
  names.set(name, id)
  return id
}

/** Та же игра, но у чёрных на points очков больше. */
export function shift(game: number, points: number): number {
  if (!points) return game
  const { number, left, right } = forms[game]!
  if (number !== undefined) return numberOf(number + points)
  const key = `${game}:${points}`
  let id = shifted.get(key)
  if (id === undefined) {
    id = gameOf(left.map((own) => shift(own, points)), right.map((own) => shift(own, points)))
    shifted.set(key, id)
  }
  return id
}

// Цена места

const STEP = 1 / 64
const walls = new Map<string, readonly [number, number]>()
/** Чем кончится место, если каждый ход стоит tax: чёрные первыми и белые первыми. */
function wallsAt(game: number, tax: number): readonly [number, number] {
  const { number, left, right } = forms[game]!
  if (number !== undefined) return [number, number]
  const key = `${game}:${tax}`
  const known = walls.get(key)
  if (known) return known
  let result: readonly [number, number] = [
    Math.max(...left.map((own) => wallsAt(own, tax)[1])) - tax,
    Math.min(...right.map((own) => wallsAt(own, tax)[0])) + tax,
  ]
  if (result[0] <= result[1]) {
    const { count } = priceOf(game)
    result = [count, count]
  }
  walls.set(key, result)
  return result
}
export interface Price {
  /** Средний счёт места. */
  count: number
  /** Сколько приносит один ход. */
  heat: number
  /** Чьё это сэнтэ. both: ход теряют оба, готэ. */
  sente: 'B' | 'W' | 'both' | null
}
const prices = new Map<number, Price>()
export function priceOf(game: number): Price {
  const { number, left, right } = forms[game]!
  if (number !== undefined) return { count: number, heat: 0, sente: null }
  const known = prices.get(game)
  if (known) return known
  const raw = (tax: number): [number, number] => [
    Math.max(...left.map((own) => wallsAt(own, tax)[1])) - tax,
    Math.min(...right.map((own) => wallsAt(own, tax)[0])) + tax,
  ]
  // Стены сходятся один раз: ищем пополам первую цену, при которой ходить уже незачем.
  let [low, high] = [0, 64]
  while (high - low > STEP) {
    const middle = (low + high) / 2
    const [a, b] = raw(middle)
    if (a <= b) high = middle
    else low = middle
  }
  const [a, b] = raw(high)
  const [c, d] = raw(low)
  const count = a === b ? a : (c + d) / 2
  const [isLeft, isRight] = [Math.abs(c - a) < STEP / 2, Math.abs(d - b) < STEP / 2]
  const price: Price = { count, heat: high, sente: isLeft ? 'B' : isRight ? 'W' : 'both' }
  prices.set(game, price)
  return price
}

// Сумма мест

const sums = new Map<string, number>()
/** На сколько впереди чёрные, если дальше оба играют лучшим образом. */
export function outcome(games: readonly number[], isBlack: boolean): number {
  let ready = 0
  const live = games.filter((game) => {
    const { number } = forms[game]!
    ready += number ?? 0
    return number === undefined
  })
  return ready + settle(live.toSorted((a, b) => a - b), isBlack)
}
function settle(live: readonly number[], isBlack: boolean): number {
  if (!live.length) return 0
  const key = `${live.join()}${isBlack ? '+' : '-'}`
  const known = sums.get(key)
  if (known !== undefined) return known
  let result = isBlack ? -Infinity : Infinity
  live.forEach((game, i) => {
    if (i && live[i - 1] === game) return
    const rest = live.toSpliced(i, 1)
    for (const own of isBlack ? forms[game]!.left : forms[game]!.right) {
      const value = outcome([...rest, own], !isBlack)
      result = isBlack ? Math.max(result, value) : Math.min(result, value)
    }
  })
  sums.set(key, result)
  return result
}
