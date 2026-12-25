// Законченные партии OGS для проверок.
/** Законченные партии: по очкам, на прямоугольной доске и отменённая. */
const past = (id: number, more: object) => ({
  id,
  width: 9,
  height: 9,
  komi: '6.50',
  players: {
    black: { id: 77, username: 'anya', ranking: 21.4 },
    white: { id: 88, username: 'Boris', ranking: 24 },
  },
  outcome: '3.5 points',
  black_lost: false,
  white_lost: true,
  ended: '2026-12-08T12:20:12.986679Z',
  ...more,
})
export const PAST = {
  next: null,
  results: [
    past(901, {}),
    past(902, { width: 9, height: 13 }),
    past(903, { outcome: 'Cancellation', white_lost: false }),
  ],
}
export const PAST_SGF = '(;GM[1]FF[4]SZ[9]KM[6.5]PB[anya]PW[Boris];B[ee](;W[cc](;B[gc])))'
