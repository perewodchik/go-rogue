import { expect, test } from 'vitest'
import { botClock, isOpen, takesGame, takesSize } from './bot-rules.ts'
import type { OgsBot } from './types.ts'

const bot = (config: OgsBot['config']): OgsBot => ({ id: 1, username: 'bot', ranking: 20, config: config! })

test('доска: число, список, любая, квадратная и границы', () => {
  for (const sizes of [
    'all',
    'square',
    9,
    [9, 13],
    [0],
    { width_range: [7, 9], height_range: [7, 9] },
  ] as const)
    expect(takesSize(bot({ allowed_board_sizes: sizes as never }), 9)).toBe(true)
  for (const sizes of [19, [13, 19], { width_range: [13, 19], height_range: [13, 19] }] as const)
    expect(takesSize(bot({ allowed_board_sizes: sizes as never }), 9)).toBe(false)
})

test('часы подгоняются под бота, система берётся та, что он знает', () => {
  const byoyomi = { main_time_range: [60, 300], period_time_range: [5, 15], periods_range: [1, 3] } as never
  const only = bot({
    allowed_time_control_systems: ['byoyomi'],
    allowed_rapid_settings: { byoyomi, fischer: {} },
  })
  expect(botClock(only, 'rapid')).toMatchObject({
    ...{ system: 'byoyomi', speed: 'rapid' },
    ...{ main_time: 180, period_time: 15, periods: 3 },
  })
  expect(botClock(only, 'blitz')).toBeNull()
})

test('старый бот: rapid играет по настройкам live, предел относится и к запасу', () => {
  const old = bot({
    _config_version: 1,
    allowed_rapid_settings: {},
    allowed_live_settings: { fischer: { max_time_range: [30, 120], time_increment_range: [3, 45] } },
  })
  expect(botClock(old, 'rapid')).toMatchObject({ speed: 'live', initial_time: 120, max_time: 120 })
})

test('день на ход: по дню, а если бот так не умеет, то с запасом', () => {
  const simple = { per_move_time_range: [43_200, 604_800] } as never
  const fischer = { max_time_range: [86_400, 604_800], time_increment_range: [43_200, 604_800] } as never
  const all = bot({
    allowed_time_control_systems: ['fischer', 'simple'],
    allowed_correspondence_settings: { simple, fischer },
  })
  expect(botClock(all, 'correspondence')).toMatchObject({ system: 'simple', per_move: 86_400 })
  const some = bot({ allowed_correspondence_settings: { fischer } })
  expect(botClock(some, 'correspondence')).toMatchObject({ initial_time: 259_200, time_increment: 86_400 })
})

test('рейтинг: границы силы. Занятый, скрытый и молчаливый бот не показан', () => {
  const strict = bot({ allowed_rank_range: ['2k', '9p'], allowed_live_settings: { fischer: {} } })
  expect([takesGame(strict, true, 27), takesGame(strict, true, 28), takesGame(strict, false, 5)]).toEqual([
    false,
    true,
    true,
  ])
  expect(isOpen(strict, 5)).toBe(true)
  for (const more of [{ hidden: true }, { decline_new_challenges: true }, { _config_version: 0 }])
    expect(isOpen(bot({ ...strict.config, ...more }), 5)).toBe(false)
})
