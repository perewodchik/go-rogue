import { themes } from '@tropa/ui'
import { contrast, READABLE, TEXT_PAIRS } from '@tropa/ui/catalog'
import styles from './ContrastTable.module.css'

const paints = themes.flatMap(({ id, name, colors, night }) => [
  { id, name, colors },
  { id: `${id}-night`, name: `${name}, ночь`, colors: night.colors },
])

/** Каждая пара «текст на поверхности» во всех районах, настоящими цветами. */
export function ContrastTable() {
  return (
    <div className={styles['scroll']} role="group" aria-label="Контраст" tabIndex={0}>
      <table className={styles['table']}>
        <thead>
          <tr>
            <td />
            {paints.map(({ id, name }) => (
              <th key={id} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TEXT_PAIRS.map(([text, surface]) => (
            <tr key={`${text} ${surface}`}>
              <th scope="row">
                {text} <span>на</span> {surface}
              </th>
              {paints.map(({ id, colors }) => {
                const ratio = contrast(colors[text], colors[surface])
                return (
                  <td
                    key={id}
                    className={ratio < READABLE ? styles['faint'] : undefined}
                    style={{ color: colors[text], background: colors[surface] }}
                  >
                    <b>Ход</b> {ratio.toFixed(1).replace('.', ',')}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
