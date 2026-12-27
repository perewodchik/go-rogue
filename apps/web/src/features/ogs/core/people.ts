// Игроки OGS: найти по нику и показать картинку. Это открыто всем, вход не нужен.
import { useEffect, useState } from 'react'
import { OGS } from '../../../platform/index.ts'
import { api } from './api.ts'
import type { OgsUser } from './types.ts'

export interface Person extends OgsUser {
  icon: string
}
interface RawPerson {
  id: number
  username: string
  ranking?: number
  icon?: string
}
const toPerson = ({ id, username, ranking = NaN, icon = '' }: RawPerson): Person => ({
  id,
  name: username,
  rank: ranking,
  icon,
})
const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** null: такого ника нет. */
export async function lookUp(name: string): Promise<Person | null> {
  const path = `players/?username=${encodeURIComponent(name)}`
  const { results = [] } = await api<{ results?: RawPerson[] }>(path)
  const found = results.find(({ username }) => isSame(username, name))
  return found ? toPerson(found) : null
}

const icons = new Map<number, Promise<string>>()
async function loadIcon(id: number): Promise<string> {
  const response = await fetch(`${OGS}/api/v1/players/${id}/`)
  return response.ok ? ((await response.json()) as RawPerson).icon || '' : ''
}
/** Картинка игрока. В списке заявок её нет, поэтому спрашиваем отдельно и один раз. */
export function useIcon(id: number): string {
  const [icon, setIcon] = useState('')
  useEffect(() => {
    let isGone = false
    if (!icons.has(id))
      icons.set(
        id,
        loadIcon(id).catch(() => ''),
      )
    void icons.get(id)!.then((url) => !isGone && setIcon(url))
    return () => {
      isGone = true
    }
  }, [id])
  return icon
}
