import {
  Button,
  ButtonLink,
  Field,
  FileButton,
  PasswordField,
  Segmented,
  Stepper,
  Switch,
  Tabs,
  TextInput,
} from '@tropa/ui'
import { useState } from 'react'
import { hrefOf } from '../../../nav/index.ts'
import { Rule, Sample, Samples, Section } from '../parts/Section.tsx'
import { ButtonStates } from './ButtonStates.tsx'
import styles from './controls.module.css'

const SIZES = [9, 13, 19].map((value) => ({ value, label: `${value}×${value}`, disabled: value === 19 }))
const TABS = [
  { id: 'all', label: 'Все' },
  { id: 'games', label: 'Партии' },
  { id: 'skills', label: 'Навыки' },
] as const

export function ControlsPage() {
  return (
    <>
      <Section name="Кнопки" about="Состояния взяты из настоящих стилей: наводить и нажимать не нужно.">
        <ButtonStates />
        <Rule good={<Invite main={1} />} bad={<Invite main={3} />}>
          {['Одна главная кнопка: ясно, что дальше', 'Три главные кнопки: выбирать приходится человеку']}
        </Rule>
      </Section>
      <Section name="Кнопки для особых случаев">
        <Samples>
          <Sample name="Button icon" when="Значок помогает узнать действие.">
            <Button icon="link">Скопировать</Button>
          </Sample>
          <Sample name="Button wide" when="На телефоне и в узкой карточке, во всю ширину.">
            <Button variant="primary" wide>
              Continue to the next lesson and take the note with you
            </Button>
          </Sample>
          <Sample name="ButtonLink" when="Ведёт на другой сайт, но стоит среди кнопок.">
            <ButtonLink href={hrefOf('dev/design/controls')} icon="external">
              Партия на OGS
            </ButtonLink>
          </Sample>
          <Sample name="FileButton" when="Открывает файл с компьютера.">
            <FileButton accept=".sgf" onFile={() => {}}>
              Открыть SGF
            </FileButton>
          </Sample>
        </Samples>
      </Section>
      <Choices />
      <Fields />
    </>
  )
}

/** Приглашение на партию: сколько в нём главных кнопок. */
const Invite = ({ main }: { main: number }) => (
  <div className={styles['invite']} inert>
    <b>Горо ждёт за доской</b>
    <Button variant="primary">Сесть за доску</Button>
    <Button variant={main > 1 ? 'primary' : 'secondary'}>Выбрать другого</Button>
    <Button variant={main > 2 ? 'primary' : 'secondary'}>Условия партии</Button>
  </div>
)

function Choices() {
  const [size, setSize] = useState(9)
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all')
  const [isOn, setOn] = useState(true)
  const [stones, setStones] = useState(0)
  return (
    <Section name="Выбор">
      <Samples>
        <Sample name="Segmented" when="Одно из двух–пяти коротких значений. Сразу видно все.">
          <Segmented label="Доска" options={SIZES} value={size} onChange={setSize} />
        </Sample>
        <Sample name="Tabs" when="Разделы внутри страницы. Меняет то, что ниже.">
          <Tabs label="Аккаунт" tabs={TABS} active={tab} onChange={setTab} />
        </Sample>
        <Sample name="Switch" when="Включить или выключить. Действует сразу, без «Сохранить».">
          <Switch label="Стук камней" on={isOn} onChange={setOn} />
          <Switch label="Координаты" on={!isOn} onChange={(on) => setOn(!on)} />
        </Sample>
        <Sample name="Stepper" when="Число, которое меняют на шаг или два.">
          <div className={styles['full']}>
            <Stepper
              label="Фора"
              less="Меньше"
              more="Больше"
              text={stones ? String(stones) : 'Без форы'}
              canLess={stones > 0}
              canMore={stones < 5}
              onStep={(step) => setStones(stones + step)}
            />
          </div>
        </Sample>
      </Samples>
    </Section>
  )
}

const Fields = () => (
  <Section name="Поля" about="Ошибка встаёт на место подсказки, поэтому форма не прыгает.">
    <Samples>
      <Sample name="Field" when="Подпись сверху, подсказка снизу.">
        <Field label="Имя" note="Так вас увидит соперник." defaultValue="Света" />
      </Sample>
      <Sample name="Field error" when="Говорит, что исправить, а не что сломалось.">
        <Field label="Логин" error="Нужно хотя бы 3 знака." defaultValue="ab" />
      </Sample>
      <Sample name="PasswordField" when="Пароль можно показать и проверить глазами.">
        <PasswordField label="Пароль" note="Не короче 8 знаков." show="Показать" hide="Скрыть" />
      </Sample>
      <Sample name="TextInput" when="Без подписи: она рядом или в aria-label.">
        <TextInput aria-label="Реплика" placeholder="Скажите что-нибудь" />
      </Sample>
    </Samples>
  </Section>
)
