// Заявки OGS для проверок: подходящая, не по силе, командная, неспешная и на прямоугольной доске.
const offer = (id: number, username: string, rank: number, more: object = {}) => ({
  challenge_id: id,
  game_id: 700,
  user_id: id * 10,
  username,
  rank,
  min_rank: 0,
  max_rank: 38,
  ranked: false,
  handicap: 0,
  komi: null,
  rules: 'japanese',
  width: 9,
  height: 9,
  challenger_color: 'automatic',
  time_control_parameters: { system: 'fischer', initial_time: 180, time_increment: 10, max_time: 600 },
  time_per_move: 15,
  rengo: false,
  invite_only: false,
  ...more,
})
const SLOW = { time_control_parameters: { system: 'simple', per_move: 86_400 }, time_per_move: 86_400 }
export const OFFERS = [
  offer(61, 'Kohai', 20.2, { challenger_color: 'black', ranked: true, rules: 'chinese' }),
  offer(62, 'Sensei', 37, { min_rank: 34 }),
  offer(63, 'Team', 21, { rengo: true }),
  offer(64, 'Slowpoke', 19, { ...SLOW, width: 19, height: 19, handicap: -1 }),
  offer(65, 'Wide', 21, { width: 19 }),
]
