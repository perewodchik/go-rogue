import { Button, StoneDot } from '@tropa/ui'
import { tokens } from '@tropa/ui/catalog'
import { Copy } from '../parts/Copy.tsx'
import { Rule, Section } from '../parts/Section.tsx'
import { Screens } from './Screens.tsx'
import styles from './shape.module.css'

export function ShapePage() {
  return (
    <>
      <Section name="Отступы" about="Расстояние между камнями и есть отступ. 2 это поправка на глаз, 40 поля страницы.">
        <ul className={styles['gaps']}>
          {tokens('s').map(({ name }) => (
            <li key={name}>
              <span>
                <StoneDot color="B" />
                <i className={styles['gap']} style={{ width: `var(${name})` }} />
                <StoneDot color="W" />
              </span>
              <Copy text={`var(${name})`}>{<b>{name.slice(4)}</b>}</Copy>
            </li>
          ))}
        </ul>
      </Section>
      <Section
        name="Скругления"
        about="Чем больше вещь, тем круглее угол. Внутренняя вещь всегда острее той, в которой лежит."
      >
        <div className={styles['corners']}>
          <Nest />
          <ul>
            {tokens('r').map(({ name, value, note }) => (
              <li key={name}>
                <i style={{ borderTopLeftRadius: name === '--r-round' ? '100%' : `var(${name})` }} />
                <span>
                  <Copy text={`var(${name})`}>
                    <b>{name === '--r-round' ? value : parseInt(value)}</b>
                  </Copy>
                  <small>{note}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Thickness />
      <Section name="Ширина экрана" about="Пять раскладок. Границы у всех экранов общие, новую проверка не пропустит.">
        <Screens />
      </Section>
    </>
  )
}

/** Вещь в вещи: у каждой свой угол со шкалы. */
const Nest = () => (
  <div className={styles['nest']} aria-hidden="true">
    <div>
      <em>28</em>
      <div>
        <em>20</em>
        <div>
          <em>16</em>
          <div>
            <em>12</em>
            <div>
              <em>6</em>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
)

function Thickness() {
  return (
    <Section name="Толщина" about="Полоска снизу есть только у кнопок и камней тропы: при нажатии они уходят вниз.">
      <ul className={styles['slabs']}>
        {tokens('lift').map(({ name, value, note }) => (
          <li key={name}>
            <i style={{ boxShadow: `0 var(${name}) 0 var(--cloth2)` }}>{parseInt(value)}</i>
            <Copy text={`var(${name})`} />
            <small>{note}</small>
          </li>
        ))}
      </ul>
      <h3 className={styles['next']}>Обводка внутрь</h3>
      <ul className={styles['slabs']}>
        {tokens('ring').map(({ name, value, note }) => (
          <li key={name}>
            <i className={styles['ring']} style={{ boxShadow: `inset 0 0 0 var(${name}) var(--accent)` }}>
              {parseInt(value)}
            </i>
            <Copy text={`var(${name})`} />
            <small>{note}</small>
          </li>
        ))}
      </ul>
      <Rule
        good={<Button variant="primary">Сесть за доску</Button>}
        bad={<span className={styles['blurred']}>Сесть за доску</span>}
      >
        {['Полоска без размытия: кнопку можно продавить', 'Размытая тень: вещь висит в воздухе']}
      </Rule>
    </Section>
  )
}
