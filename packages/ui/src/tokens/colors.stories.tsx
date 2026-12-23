import { themes } from '../themes/index.ts'
import styles from './tokens.stories.module.css'

export default { title: 'Цвета' }

const names = Object.keys(themes[0]!.colors)

export function Районы() {
  return (
    <table className={styles['colors']}>
      <thead>
        <tr>
          <td />
          {names.map((name) => (
            <th key={name}>{name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {themes.map((theme) => (
          <tr key={theme.id}>
            <th>{theme.name}</th>
            {Object.entries(theme.colors).map(([name, color]) => (
              <td
                key={name}
                style={{ background: color as string }}
                title={`--${name}: ${color as string}`}
              />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Состояния() {
  return (
    <p className={styles['row']}>
      {['ok', 'bad', 'edge'].map((name) => (
        <span key={name} className={styles['chip']} style={{ background: `var(--${name})` }}>
          --{name}
        </span>
      ))}
    </p>
  )
}
