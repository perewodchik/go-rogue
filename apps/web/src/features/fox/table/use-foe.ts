// Что известно о сопернике: ваши прошлые встречи и последние партии с сайта Fox.
import { otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import type { FoxGame } from '@tropa/protocol'
import { useEffect, useState } from 'react'
import { useSaved } from '../../../model/index.ts'
import { request } from '../../../platform/index.ts'
import { foeScore, type Met, metBefore } from '../core/foe.ts'

/** Строки под именем соперника. Ник на сайте находится не всегда: тогда молчим. */
export function useFoe(game: FoxGame | null): string[] {
  const { t } = useI18n()
  const name = game ? game.players[otherColor(game.me)].name : ''
  const games = useSaved((state) => state.games)
  const [form, setForm] = useState<Met | null>(null)
  useEffect(() => {
    setForm(null)
    if (!name) return
    let isGone = false
    request('GET /api/fox/games', undefined, { query: { name } })
      .then((past) => !isGone && setForm(foeScore(past.games, past.name || name)))
      .catch(() => {})
    return () => {
      isGone = true
    }
  }, [name])
  if (!game) return []
  const met = metBefore(games, name, game.id)
  return [
    met.won + met.lost ? t('Ваши встречи {a} : {b}', { a: met.won, b: met.lost }) : t('Встретились впервые'),
    form
      ? t('Последние {n} у соперника: {a} : {b}', { n: form.won + form.lost, a: form.won, b: form.lost })
      : '',
  ].filter(Boolean)
}
