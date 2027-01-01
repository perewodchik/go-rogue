// Приёмы, которых случайные формы не дают, нарисованы руками: node curriculum/endgame/hand.ts
// Итог в .work/endgame-hand.jsonl, дальше те же проверки, что и у остальных.
import { writeFileSync } from 'node:fs'
import { BLACK, pointAt, WHITE } from '../../packages/go/src/index.ts'
import { gtpOf } from '../../packages/engine/check/katago.ts'
import { LIMIT } from './areas.ts'
import type { Found } from './find.ts'
import { readPlaces } from './places.ts'
import { Table } from './tree.ts'

// Прыжка обезьяны нет: место под ним слишком большое, и ответ зависит от того, где его обрезать.
const BOARDS: Record<string, string> = {
  hane: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. .X.XO.O.. .X.XO..O. .XXXO.OO. .X.XO.O.. .........',
  clamp: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. ...XO.... .X.XO..O. ..XXO.O.. .X.XX.O.. .........',
  hane2: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. ...XO.... .X.XO..O. .XXXOOOO. ...X.O... .........',
  throw: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. ...XO.... .X.XO..O. .XXXXOOO. ...XO.O.. ....O....',
  descent: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. ...XO.... .X.XO..O. ..XXXOO.. .X...X.O. .........',
  hane3: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. .X.XO.O.. .XXXO..O. .X.XOOOO. .X.X.X.O. .........',
  gap: '.X.XO.O.. .X.XO.O.. XXXXOOOOO .X.XO..O. ...XO.... .X.XO..O. ..XXXOO.. .X...XO.. .........',
}
LIMIT.boards = 150_000
const lines = Object.entries(BOARDS).flatMap(([name, text], i) => {
  const started = Date.now()
  const rows = text.split(' ')
  const of = (sign: string) => rows.flatMap((row, y) => [...row].flatMap((cell, x) => (cell === sign ? [pointAt(x, y)] : [])))
  const stones = { size: 9, black: of('X'), white: of('O') }
  const places = readPlaces(stones, 14)
  console.log(name, Date.now() - started, 'мс', places ? places.filter(({ heat }) => heat > 0).map(({ black, white, heat, sente }) => `${black}/${white} ${heat} ${sente}`) : 'не посчитать')
  if (!places) return []
  for (const side of [BLACK, WHITE] as const) {
    const options = new Table(stones, places, 1).options(side)
    console.log('  ', side === BLACK ? 'чёрные' : 'белые', options.slice(0, 7).map(({ point, value }) => `${gtpOf(new Table(stones, places, 1).nameOf(point), 9)}:${options[0]!.value - value}`).join(' '))
  }
  return [JSON.stringify({ game: 'self-h', ply: i + 1, ...stones, turn: 'B', dead: 0, places } satisfies Found)]
})
writeFileSync('.work/endgame-hand.jsonl', `${lines.join('\n')}\n`)
