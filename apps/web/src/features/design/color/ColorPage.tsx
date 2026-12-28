import { findTheme } from '@tropa/ui'
import { fixedColors } from '@tropa/ui/catalog'
import type { CSSProperties } from 'react'
import { useIsNight } from '../../../model/index.ts'
import { Copy } from '../parts/Copy.tsx'
import { Section } from '../parts/Section.tsx'
import { usePaint } from '../theme.ts'
import styles from './color.module.css'
import { ContrastTable } from './ContrastTable.tsx'
import { Districts } from './Districts.tsx'
import { roleGroups } from './roles.ts'

export function ColorPage() {
  return (
    <>
      <Section
        name="Семь районов, днём и ночью"
        about="Нажмите на район: приложение перекрасится вместе с меню. Ночные цвета появляются в тёмной теме."
      >
        <Districts />
      </Section>
      <Roles />
      <Section
        name="Читается ли текст"
        about="Число показывает контраст. Меньше 4,5 проверка не пропустит ни в одном районе."
      >
        <ContrastTable />
      </Section>
      <Section
        name="Одинаковые везде"
        about="Дерево, фонари и камни не меняются вместе с районом: по ним узнают «Тропу»."
      >
        <Fixed />
      </Section>
    </>
  )
}

function Roles() {
  const [theme] = usePaint()
  const { name, colors } = findTheme(theme, useIsNight())
  return (
    <Section name="Роли" about={`Шестнадцать красок района. Сейчас: ${name}. Нажим копирует переменную.`}>
      <div className={styles['racks']}>
        {roleGroups.map(({ group, roles }) => (
          <div key={group} className={styles['rack']} style={{ gridColumn: `span ${roles.length}` }}>
            <h3>{group}</h3>
            <ul style={{ '--count': roles.length } as CSSProperties}>
              {roles.map(({ id, use }) => (
                <li key={id}>
                  <Copy text={`var(--${id})`} className={styles['strip']}>
                    <i style={{ backgroundColor: `var(--${id})` }} />
                    <b>{id}</b>
                    <small>{colors[id]}</small>
                  </Copy>
                  <p>{use}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}

function Fixed() {
  return (
    <div className={styles['fixed']}>
      {fixedColors().map(({ about, colors }) => (
        <div key={about}>
          <p>{about}</p>
          <ul>
            {colors.map(({ name }) => (
              <li key={name}>
                <Copy text={`var(${name})`} className={styles['chip']}>
                  <i style={{ background: `var(${name})` }} />
                  {name.slice(2)}
                </Copy>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
