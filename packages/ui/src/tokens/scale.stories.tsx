import { exceptions, type Token, tokens } from '../catalog/index.ts'
import styles from './tokens.stories.module.css'

export default { title: 'Шкала' }

function Sizes({ list }: { list: Token[] }) {
  return list.map(({ name, value, note }) => (
    <p key={name} style={{ fontSize: `var(${name})`, lineHeight: 1.4 }}>
      {name.slice(4)}, {value} {note && <small className={styles['place']}>{note}</small>}
    </p>
  ))
}
function Bars({ list }: { list: Token[] }) {
  return list.map(({ name, value, note }) => (
    <p key={name} className={styles['row']}>
      <i className={styles['bar']} style={{ width: `var(${name})` }} />
      {name} {value} {note && <small className={styles['place']}>{note}</small>}
    </p>
  ))
}

export const Текст = () => <Sizes list={tokens('t')} />
export const Отступы = () => <Bars list={tokens('s')} />
export const Скругления = () => (
  <div className={styles['row']}>
    {tokens('r').map(({ name }) => (
      <span key={name} className={styles['corner']} style={{ borderRadius: `var(${name})` }}>
        {name.slice(4)}
      </span>
    ))}
  </div>
)
export const Толщина = () => (
  <div className={styles['row']}>
    {tokens('lift').map(({ name }) => (
      <span key={name} className={styles['corner']} style={{ boxShadow: `0 var(${name}) 0 var(--edge)` }}>
        {name.slice(7)}
      </span>
    ))}
  </div>
)

export function Исключения() {
  return (
    <>
      <p>Всё, что в прототипе не легло на шкалу. Рядом названы его стили, где величина встречается.</p>
      <Sizes list={exceptions('t')} />
      {(['s', 'r', 'lift', 'time'] as const).map((group) => (
        <Bars key={group} list={exceptions(group)} />
      ))}
    </>
  )
}
