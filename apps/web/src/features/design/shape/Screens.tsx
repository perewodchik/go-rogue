import styles from './Screens.module.css'

interface Screen {
  name: string
  /** Окно, на котором раскладку проверяют. */
  size: [width: number, height: number]
  range: string
  about: string
  look: 'phone' | 'tablet' | 'desktop' | 'wide'
}
const SCREENS: Screen[] = [
  { name: 'phone', size: [390, 844], range: 'до 760', about: 'Меню внизу, лист под доской', look: 'phone' },
  { name: 'tablet', size: [820, 1180], range: '761–1239', about: 'Одна колонка, меню короче', look: 'tablet' },
  { name: 'short', size: [1366, 768], range: 'ниже 800', about: 'Всё плотнее по высоте', look: 'desktop' },
  { name: 'desktop', size: [1440, 900], range: 'от 1240', about: 'Доска и лист рядом', look: 'desktop' },
  { name: 'wide', size: [1920, 1080], range: 'от 1560', about: 'Поля шире, доска крупнее', look: 'wide' },
]
/** Во сколько раз рисунок меньше настоящего окна. */
const SCALE = 8

/** Пять окон в одном масштабе: где меню, доска и лист. */
export const Screens = () => (
  <ul className={styles['screens']}>
    {SCREENS.map(({ name, size: [width, height], range, about, look }) => (
      <li key={name}>
        <div
          className={`${styles['frame']} ${styles[look]}`}
          style={{ width: width / SCALE, aspectRatio: `${width} / ${height}` }}
          aria-hidden="true"
        >
          <i className={styles['menu']}>
            {Array.from({ length: 4 }, (_, i) => (
              <b key={i} />
            ))}
          </i>
          <i className={styles['board']} />
          <i className={styles['sheet']} />
        </div>
        <h3>{name}</h3>
        <p>
          {range} <small>{`${width}×${height}`}</small>
        </p>
        <p>{about}</p>
      </li>
    ))}
  </ul>
)
