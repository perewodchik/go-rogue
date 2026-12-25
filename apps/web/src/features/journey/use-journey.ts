import type { Visit, VisitSteps } from '@tropa/protocol'
import { useEffect, useState } from 'react'
import { errorText, request } from '../../platform/index.ts'

/** Столько заходов сервер отдаёт за раз. */
export const MOST_AT_ONCE = 40

export interface Loaded<T> {
  data: T | null
  error: string
}

function useLoaded<T>(load: () => Promise<T>, key: string): Loaded<T> {
  const [state, setState] = useState<Loaded<T> & { key: string }>({ data: null, error: '', key })
  useEffect(() => {
    let isHere = true
    const put = (data: T | null, error = '') => isHere && setState({ data, error, key })
    load().then(
      (data) => put(data),
      (error: unknown) => put(null, errorText(error)),
    )
    return () => {
      isHere = false
    }
    // Запрос целиком описан ключом.
  }, [key])
  // Пока грузится следующее, прошлое уже не показываем.
  return state.key === key ? state : { data: null, error: '' }
}

/** Больше тысячи за раз сервер не берёт. */
const REMOVE_AT_ONCE = 500

export async function removeVisits(visits: readonly Visit[]): Promise<void> {
  const ids = visits.map(({ id }) => id)
  for (let i = 0; i < ids.length; i += REMOVE_AT_ONCE)
    await request('POST /api/journey/remove', { visits: ids.slice(i, i + REMOVE_AT_ONCE) })
}

export const useVisits = (round: number): Loaded<Visit[]> =>
  useLoaded(() => request('GET /api/journey/visits').then(({ visits }) => visits), String(round))

/** События заходов, новые заходы сверху. */
export function useSteps(visits: readonly Visit[]): Loaded<VisitSteps[]> {
  const ids = visits
    .slice(0, MOST_AT_ONCE)
    .map(({ id }) => id)
    .join(',')
  return useLoaded(
    () =>
      request('GET /api/journey/steps', undefined, { query: { visits: ids } }).then(({ visits }) => visits),
    ids,
  )
}
