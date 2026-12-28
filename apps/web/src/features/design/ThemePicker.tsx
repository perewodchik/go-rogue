import { findTheme, themes } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { useIsNight } from '../../model/index.ts'
import { usePaint } from './theme.ts'
import styles from './ThemePicker.module.css'

/** Шесть районов камешками. Красит всё приложение вместе с меню, пока не уйдёте из каталога. */
export function ThemePicker() {
  const [theme, paint] = usePaint()
  const isNight = useIsNight()
  const { name, when } = findTheme(theme)
  return (
    <div className={styles['picker']}>
      <div role="radiogroup" aria-label="Район">
        {themes.map(({ id }) => findTheme(id, isNight)).map(({ id, name, colors }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === theme}
            aria-label={name}
            title={name}
            style={
              { '--sky': colors.sky, '--cloth': colors.cloth, '--accent': colors.accent } as CSSProperties
            }
            onClick={() => paint(id)}
          />
        ))}
      </div>
      <p>
        <b>{name}</b> {when.toLowerCase()}
      </p>
    </div>
  )
}
