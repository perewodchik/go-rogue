import { useState } from 'react'
import styles from './Photo.module.css'

/** Картинка игрока с другого сайта. Нет её или не загрузилась: первая буква имени. */
export function Photo({ src, name }: { src?: string | undefined; name: string }) {
  const [broken, setBroken] = useState('')
  return (
    <i className={styles['photo']} aria-hidden>
      {src && src !== broken ? (
        <img src={src} alt="" loading="lazy" draggable={false} onError={() => setBroken(src)} />
      ) : (
        ([...name][0] ?? '?').toUpperCase()
      )}
    </i>
  )
}
