// Что лежит по адресу #g/<номер>. Если открыть нечего, объясняет почему и предлагает, что делать.
import { i18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { accountReady, findGame, getSaved, rememberGame } from '../../model/index.ts'
import { go, openGame, type Replay } from '../../nav/index.ts'
import { errorText, hasServer, request, ServerError } from '../../platform/index.ts'
import type { Desk } from '../../table/index.ts'
import { fromFriendGame, fromHistory } from './replays.ts'

export type Found = { replay: Replay } | { game: GameView }
const HOUR = 3_600_000

const kept = (id: string): Found | null => {
  const own = findGame(getSaved(), id)
  return own?.rec ? { replay: fromHistory(own, own.rec) } : null
}
/** Запись, ради которой сервер не нужен: партия не с человеком или сервера нет. */
export function ownRecord(id: string): Found | null {
  const kind = findGame(getSaved(), id)?.kind
  return hasServer() && (kind === 'friend' || kind === 'guest') ? null : kept(id)
}

export async function findGameAt(desk: Desk, id: string): Promise<Found | null> {
  const { t } = i18n.now
  desk.say({ title: t('Открываем партию') })
  const isOn = await accountReady()
  desk.signal.throwIfAborted()
  if (!isOn) return kept(id) ?? noServer(desk)
  try {
    const answer = await request('GET /api/games/:id', undefined, { id })
    desk.signal.throwIfAborted()
    if (answer.game === null) return { replay: fromHistory(answer.record, answer.record.rec) }
    return ofServer(answer.game)
  } catch (error) {
    desk.signal.throwIfAborted()
    return kept(id) ?? failed(desk, id, error)
  }
}

/** Свою партию ещё час показываем за столом: там итог, разговор и «Ещё раз». */
function ofServer(game: GameView): Found {
  const { phase, result, you, ended, clock } = game
  if (phase !== 'end' || !result) return { game }
  if (result.by === 'cancel') return { game }
  rememberGame(game)
  const now = clock?.now ?? Date.now()
  return you && now - ended <= HOUR ? { game } : { replay: fromFriendGame(game) }
}

async function noServer(desk: Desk): Promise<null> {
  const { t } = i18n.now
  if (hasServer()) {
    await desk.ask({
      title: t('Нет связи с сервером'),
      body: t('Партия на месте, она хранится на сервере. Проверьте, что он запущен.'),
      go: t('Попробовать ещё раз'),
    })
    location.reload()
    return null
  }
  await desk.ask({
    title: t('Партия живёт на сервере'),
    body: t(
      'Страница открыта без него. Дважды щёлкните start.cmd в папке приложения и откройте ссылку снова.',
    ),
    go: t('Понятно'),
  })
  go({ screen: 'play', section: 'friend' })
  return null
}

async function failed(desk: Desk, id: string, error: unknown): Promise<null> {
  const { t } = i18n.now
  if (error instanceof ServerError && error.code === 'none') {
    await desk.ask({
      title: t('Такой партии нет'),
      body: t('Ссылка скопирована не целиком, или приглашение отменили.'),
      go: t('К партиям'),
    })
    go({ screen: 'play', section: 'friend' })
    return null
  }
  await desk.ask({
    title: t('Не получилось'),
    body: errorText(error),
    go: t('Попробовать ещё раз'),
  })
  openGame(id)
  return null
}
