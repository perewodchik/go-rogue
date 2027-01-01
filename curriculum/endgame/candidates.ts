// Что годится для курса из найденного: node curriculum/endgame/candidates.ts <доля>
//
// Для каждой позиции и обеих очередей хода пробует все виды заданий. Берёт .work/endgame-<доля>.jsonl, итог в .work/end-candidates-<доля>.jsonl.
import { readFileSync, writeFileSync } from 'node:fs'
import type { Color } from '../../packages/go/src/index.ts'
import { LIMIT, TooBig } from './areas.ts'
import type { Found } from './find.ts'
import { type Ask, makeChoose, makePlay, makePrice, makeSente } from './make.ts'
import { depthOf } from './tree.ts'

// После хода разбора первоначальных камней меньше, и досок бывает больше, чем при поиске.
LIMIT.boards = 100_000
const share = process.argv[2] ?? '0'
const list = readFileSync(`.work/endgame-${share}.jsonl`, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Found)
/** Место разрослось по ходу игры: позиция не годится. */
function tryMake(found: Found, turn: Color) {
  try {
    return { price: turn === found.turn ? makePrice(found) : null, sente: makeSente(found, turn), choose: makeChoose(found, turn), play: makePlay(found, turn) }
  } catch (error) {
    if (error instanceof TooBig) return {}
    throw error
  }
}
const lines: string[] = []
type Made = ReturnType<typeof makePrice> | ReturnType<typeof makeSente> | ReturnType<typeof makeChoose> | ReturnType<typeof makePlay>
const count: Record<string, number> = {}
const seen = new Set<string>()
for (const found of list)
  for (const turn of ['B', 'W'] as const) {
    const made = tryMake(found, turn)
    for (const [ask, one] of Object.entries(made) as [Ask, Made][]) {
      if (!one) continue
      const key = `${ask}${turn}${one.black}|${one.white}`
      if (seen.has(key)) continue
      seen.add(key)
      const depth = 'tree' in one ? depthOf(one.tree as never) : 0
      count[ask + (depth ? Math.min(depth, 8) : '')] = (count[ask + (depth ? Math.min(depth, 8) : '')] ?? 0) + 1
      lines.push(JSON.stringify({ ask, turn, depth, hot: found.places.filter(({ heat }) => heat >= 0.5).length, found, one }))
    }
  }
writeFileSync(`.work/end-candidates-${share}.jsonl`, `${lines.join('\n')}\n`)
console.log(list.length, count)
