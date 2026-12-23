import { useState } from 'react'
import { Button, ButtonLink } from './Button.tsx'
import { Field, PasswordField, TextInput } from './Field.tsx'
import { Segmented } from './Segmented.tsx'
import { Stepper } from './Stepper.tsx'
import { Switch } from './Switch.tsx'
import { Tabs } from './Tabs.tsx'

export default { title: 'Кнопки и поля' }

export const Кнопки = () => (
  <>
    <Button variant="primary">Дальше</Button> <Button>Ещё раз</Button>{' '}
    <Button variant="danger">Удалить</Button> <ButtonLink href="#кнопки">Ссылка</ButtonLink>
  </>
)
export const Со_значком = () => <Button icon="link">Скопировать</Button>
export const Нельзя_нажать = () => (
  <>
    <Button variant="primary" disabled>
      Дальше
    </Button>{' '}
    <Button disabled>Ещё раз</Button>
  </>
)
export const Во_всю_ширину = () => (
  <Button variant="primary" wide>
    Continue to the next lesson and take the note with you
  </Button>
)

const SIZES = [9, 13, 19].map((value) => ({ value, label: `${value}×${value}`, disabled: value === 19 }))
export function Переключатель() {
  const [size, setSize] = useState(9)
  return <Segmented label="Доска" options={SIZES} value={size} onChange={setSize} />
}

const TABS = [
  { id: 'all', label: 'Обзор' },
  { id: 'games', label: 'Партии' },
  { id: 'skills', label: 'Навыки' },
] as const
export function Разделы() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all')
  return <Tabs label="Аккаунт" tabs={TABS} active={tab} onChange={setTab} />
}

export function Включатель() {
  const [on, setOn] = useState(true)
  return (
    <>
      <Switch label="Стук камней" on={on} onChange={setOn} />
      <Switch label="Координаты на доске" on={!on} onChange={(off) => setOn(!off)} />
    </>
  )
}

export function Счётчик() {
  const [n, setN] = useState(0)
  const text = n ? `${n}` : 'Без форы'
  const labels = { label: 'Фора', less: 'Меньше', more: 'Больше' }
  return <Stepper {...labels} text={text} canLess={n > 0} canMore={n < 5} onStep={(d) => setN(n + d)} />
}

export const Поле = () => <Field label="Имя" note="Так вас увидит соперник." defaultValue="Света" />
export const Ошибка = () => <Field label="Логин" error="Нужно хотя бы 3 знака." defaultValue="ab" />
export const Пароль = () => (
  <PasswordField label="Пароль" note="Не короче 8 знаков." show="Показать" hide="Скрыть" />
)
export const Без_подписи = () => <TextInput aria-label="Реплика" placeholder="Скажите что-нибудь" />
