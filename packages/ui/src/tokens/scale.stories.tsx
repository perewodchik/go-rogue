import scale from './scale.css?raw'
import exceptions from './exceptions.css?raw'
import styles from './tokens.stories.module.css'

export default { title: 'Шкала' }

const read = (text: string, group: string) =>
  [...text.matchAll(new RegExp(`(--${group}-[\\w-]+): ([^;]+);(?: /\\* (.*?) \\*/)?`, 'g'))].map(
    ([, name, value, place]) => ({ name: name!, value: value!, place }),
  )

function Sizes({ text }: { text: string }) {
  return read(text, 't').map(({ name, value, place }) => (
    <p key={name} style={{ fontSize: `var(${name})`, lineHeight: 1.4 }}>
      {name.slice(4)}, {value} {place && <small className={styles['place']}>{place}</small>}
    </p>
  ))
}
function Bars({ text, group }: { text: string; group: string }) {
  return read(text, group).map(({ name, value, place }) => (
    <p key={name} className={styles['row']}>
      <i className={styles['bar']} style={{ width: `var(${name})` }} />
      {name} {value} {place && <small className={styles['place']}>{place}</small>}
    </p>
  ))
}

export const Текст = () => <Sizes text={scale} />
export const Отступы = () => <Bars text={scale} group="s" />
export const Скругления = () => (
  <div className={styles['row']}>
    {read(scale, 'r').map(({ name }) => (
      <span key={name} className={styles['corner']} style={{ borderRadius: `var(${name})` }}>
        {name.slice(4)}
      </span>
    ))}
  </div>
)
export const Толщина = () => (
  <div className={styles['row']}>
    {read(scale, 'lift').map(({ name }) => (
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
      <Sizes text={exceptions} />
      {['s', 'r', 'lift', 'time'].map((group) => (
        <Bars key={group} text={exceptions} group={group} />
      ))}
    </>
  )
}
