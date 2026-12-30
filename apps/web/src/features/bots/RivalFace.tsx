import { Portrait, SignPortrait } from '@tropa/ui'
import { ANCHORS } from './core/players.ts'

/** Картинки ботов из их профилей на OGS, имя файла это номер игрока там. */
const FACES = import.meta.glob<string>('./faces/*.webp', { eager: true, query: '?url', import: 'default' })

/** Картинка бота OGS. Своей нет: короткий знак в круге. */
export function RivalFace({ ogs, name }: { ogs: number; name: string }) {
  const image = FACES[`./faces/${ogs}.webp`]
  if (image) return <Portrait image={image} color="transparent" />
  const anchor = Object.values(ANCHORS).find((own) => own.name === name)
  return <SignPortrait sign={anchor?.sign ?? name.slice(0, 1)} />
}
