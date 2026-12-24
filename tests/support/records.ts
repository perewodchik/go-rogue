// Записи партий для сценариев и снимков.
/** Файл из Fox: коми без запятой, разряды иероглифами, фора, пас, ветка и пояснение. */
export const SGF = `(;GM[1]FF[4]SZ[9]KM[650]HA[2]PB[Honinbo]BR[9段]PW[]WR[3級]DT[2026-03-11]RE[W+2.50]AB[gc][cg]
;W[ee];B[ce]C[пояснение];W[ec](;B[gg];W[];B[ge];W[cc])(;B[aa]))`
/** Самоубийство и ход на занятое: проверяли не мы, камень встаёт. */
export const ODD_SGF = '(;SZ[5]PB[A]PW[B];B[ba];W[ee];B[ab];W[aa];B[aa])'
export const upload = (text: string, name = 'game.sgf') => ({
  name,
  mimeType: 'application/x-go-sgf',
  buffer: Buffer.from(text),
})

const stones = 'ee gc cc cg gg ge fe fd'.split(' ')
const log = stones.map((p, i) => [i % 2 ? 'W' : 'B', p])
/** Партия с персонажем с ходами, номер k. */
export const botGame = (k: number, at: number) => ({
  id: `many-${k}`,
  kind: 'bot',
  foe: 'nao',
  won: k % 2 === 0,
  sum: { t: 'Вы {a}, {foe} {b}', v: { a: 45, foe: 'Нао', b: 36 } },
  n: 9,
  me: 'B',
  at,
  rec: { komi: 6.5, me: 'B', setup: { b: [], w: [] }, log },
})
