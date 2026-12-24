import { heroes, type HeroId, people, type PersonId } from '@tropa/content'
import { Icon, Portrait } from '@tropa/ui'
import { iconGroups } from '@tropa/ui/catalog'
import { faceOf } from '../../../model/index.ts'
import { Copy } from '../parts/Copy.tsx'
import { Section } from '../parts/Section.tsx'
import styles from './icons.module.css'

const ids = <Id extends string>(group: Record<Id, unknown>) => Object.keys(group) as Id[]

export function IconsPage() {
  return (
    <>
      <Section
        name="Значки"
        about="Цвет берут у текста, размер у места. Смысл называет подпись рядом или у самой кнопки."
      >
        {Object.entries(iconGroups).map(([group, names]) => (
          <div key={group} className={styles['group']}>
            <h3>{group}</h3>
            <ul>
              {names.map((name) => (
                <li key={name}>
                  <Copy text={`<Icon name="${name}" />`} className={styles['icon']}>
                    <Icon name={name} />
                    {name}
                  </Copy>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>
      <Section name="Персонажи" about="У каждого свой цвет: он за портретом и под именем в сцене.">
        <ul className={styles['people']}>
          {ids<PersonId>(people).map((id) => {
            const { name, role, color } = people[id]
            return (
              <li key={id}>
                <Portrait {...faceOf(id)} />
                <div>
                  <b>{name}</b>
                  <small>{role}</small>
                  <Copy text={color} />
                </div>
              </li>
            )
          })}
        </ul>
      </Section>
      <Section name="Портреты игрока" about="Из них выбирают себя в настройках аккаунта.">
        <ul className={styles['people']}>
          {ids<HeroId>(heroes).map((id) => (
            <li key={id}>
              <Portrait {...faceOf(id)} />
              <div>
                <b>{id}</b>
                <Copy text={heroes[id]} />
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
