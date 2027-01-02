import { Button } from '../primitives/Button.tsx'
import { Card } from '../primitives/Card.tsx'
import { Banner } from './Banner.tsx'
import { Bubble } from './Bubble.tsx'
import { Columns } from './Columns.tsx'
import { Confirm } from './Confirm.tsx'
import { Mentor } from './Mentor.tsx'
import { NoteBox } from './NoteBox.tsx'
import { StepBar } from './StepBar.tsx'
import { StepStones } from './StepStones.tsx'

export default { title: 'Реплики и пояснения' }

const FACE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="4" r="2.4"/></svg>',
)}`
const stay = () => {}

export const Реплика = () => <Bubble>Прошу. Чёрные ваши.</Bubble>
export const Молчит = () => <Bubble tone="idle">Мика думает</Bubble>
export const Подсказка = () => <Bubble tone="tip">Посмотрите на левый верхний угол.</Bubble>
export const Учитель = () => <Mentor face={{ color: '#f6b23c', image: FACE }} name="Мика" />
export const Ответы = () => (
  <>
    <NoteBox>Нажмите на пункт.</NoteBox>
    <NoteBox tone="ok">Верно, камень снят.</NoteBox>
    <NoteBox tone="bad">Здесь у камня нет дыханий.</NoteBox>
    <NoteBox small>Мелкое пояснение в карточке.</NoteBox>
  </>
)
export const Полоса_шагов = () => <StepBar label="Решено 2 из 7" done={2} count={7} />
export const Шаги = () => <StepStones label="Шаг 3 из 7" at={2} count={7} />
export const Длинный_ряд = () => <StepStones label="Шаг 5 из 14" at={4} count={14} />
export const Шаги_с_переходом = () => (
  <StepStones
    label="Шаг 2 из 7"
    at={1}
    count={7}
    walk={{ reach: 4, labelOf: (i) => `Шаг ${i + 1} из 7`, go: stay }}
  />
)
export const Точно = () => (
  <Confirm
    title="Стереть прогресс?"
    text="Вернуть его нельзя."
    yes="Стереть"
    no="Отмена"
    onYes={stay}
    onNo={stay}
  />
)

export const Полоса = () => (
  <Banner>
    <div>
      <h2>Лестница</h2>
      <p>Урок пройден, задач ещё не решали.</p>
    </div>
    <Button variant="primary">Решать задачи</Button>
  </Banner>
)
export const Столбцы = () => (
  <Columns
    widths={[[680, 2]]}
    items={['Первая', 'Вторая', 'Третья', 'Четвёртая'].map((name) => (
      <Card key={name}>{name}</Card>
    ))}
  />
)
