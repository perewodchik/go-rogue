import { Icon, type IconName } from '../icons/Icon.tsx'
import { shapes } from '../icons/shapes.tsx'
import { Card } from './Card.tsx'
import { Portrait } from './Portrait.tsx'
import { StoneDot } from './StoneDot.tsx'
import styles from './marks.stories.module.css'

export default { title: 'Метки и карточки' }

const FACE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="4" r="2.4"/><path d="M1 10a4 4 0 018 0z"/></svg>',
)}`

export const Значки = () => (
  <ul className={styles['icons']}>
    {(Object.keys(shapes) as IconName[]).map((name) => (
      <li key={name}>
        <Icon name={name} />
        {name}
      </li>
    ))}
  </ul>
)
export const Портрет = () => <Portrait color="#f6b23c" image={FACE} />
export const Камни = () => (
  <div className={styles['row']}>
    <StoneDot color="B" />
    <StoneDot color="W" />
    <StoneDot color="accent" />
  </div>
)
export const Карточка = () => <Card>Лист бумаги на фоне района</Card>
