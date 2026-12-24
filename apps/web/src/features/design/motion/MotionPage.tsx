import { Button, Segmented, StoneDot } from '@tropa/ui'
import { type Token, tokens } from '@tropa/ui/catalog'
import { type CSSProperties, useState } from 'react'
import { prefersCalm } from '../../../platform/index.ts'
import { Copy } from '../parts/Copy.tsx'
import { Section } from '../parts/Section.tsx'
import styles from './motion.module.css'

const PACES = [
  { value: 1, label: 'Как в игре' },
  { value: 5, label: 'В 5 раз медленнее' },
]

export function MotionPage() {
  const layers = tokens('z')
  const first = layers.findIndex(({ value }) => Number(value) > 10)
  return (
    <>
      <Race />
      <Section
        name="Слои страницы"
        about="Кто кого закрывает. Плиты лежат по-настоящему: порядок задаёт сама переменная."
      >
        <Pile layers={layers.slice(first)} />
      </Section>
      <Section name="Слои внутри одной вещи" about="Считаются заново в каждой карточке и за каждым столом.">
        <Pile layers={layers.slice(0, first)} />
      </Section>
    </>
  )
}

/** Камни бегут одновременно, каждый со своей скоростью: так длительности видно рядом. */
function Race() {
  const [isThere, setThere] = useState(false)
  const [pace, setPace] = useState(1)
  return (
    <Section
      name="Длительности"
      about="Пустите камни: каждый доедет за своё время."
      side={
        <div className={styles['start']}>
          <Segmented label="Скорость" options={PACES} value={pace} onChange={setPace} />
          <Button variant="primary" onClick={() => setThere(!isThere)}>
            {isThere ? 'Вернуть камни' : 'Пустить камни'}
          </Button>
        </div>
      }
    >
      {prefersCalm() && (
        <p className={styles['calm']}>Устройство просит меньше движения, поэтому камни встают сразу.</p>
      )}
      <ul className={styles['race']} style={{ '--pace': pace } as CSSProperties}>
        {tokens('time').map(({ name, value, note }) => (
          <li key={name}>
            <span>
              <Copy text={`var(${name})`}>
                <b>{value.replace('ms', ' мс')}</b>
              </Copy>
              <small>{note}</small>
            </span>
            <div className={isThere ? styles['there'] : undefined}>
              <i className={styles['run']} style={{ transitionDuration: `calc(var(${name}) * var(--pace))` }}>
                <StoneDot color="accent" />
              </i>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function Pile({ layers }: { layers: Token[] }) {
  return (
    <ol className={styles['pile']}>
      {layers.map(({ name, value, note }) => (
        <li key={name} style={{ zIndex: `var(${name})` }}>
          <Copy text={`var(${name})`}>
            <b>{value.replace('-', '−')}</b>
            <span>{name.slice(4)}</span>
            <small>{note}</small>
          </Copy>
        </li>
      ))}
    </ol>
  )
}
