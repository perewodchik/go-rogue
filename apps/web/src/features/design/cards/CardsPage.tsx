import {
  Banner,
  Bubble,
  Button,
  Card,
  Chips,
  Confirm,
  Mentor,
  NoteBox,
  Rank,
  StepDots,
  StoneDot,
} from '@tropa/ui'
import { useState } from 'react'
import { faceOf } from '../../../model/index.ts'
import { Sample, Samples, Section } from '../parts/Section.tsx'
import styles from './cards.module.css'

export function CardsPage() {
  return (
    <>
      <Banner>
        <div>
          <h2>Banner</h2>
          <p>Главное дело страницы: полоса ткани и одна кнопка. На странице он один и стоит первым.</p>
        </div>
        <Button variant="primary">Решать задачи</Button>
      </Banner>
      <Section name="Карточки" about="Каждый белый лист в этом каталоге тоже Card.">
        <Samples>
          <Sample name="Card" when="Лист бумаги на фоне района.">
            <div className={styles['ground']}>
              <Card>Лестница: урок пройден, задач ещё не решали.</Card>
            </div>
          </Sample>
          <Sample name="Confirm" when="«Точно?» на месте кнопки, без окна поверх страницы.">
            <Erase />
          </Sample>
          <Sample name="Chips" when="Короткие сведения строкой: условия партии, сила, счёт.">
            <Chips items={['9×9', 'коми 5,5', 'без форы']} />
          </Sample>
          <Sample name="Banner small" when="Та же полоса, но внутри карточки.">
            <div className={styles['full']}>
              <Banner small>
                <p>Осталось две задачи.</p>
              </Banner>
            </div>
          </Sample>
        </Samples>
      </Section>
      <Voices />
      <Answers />
    </>
  )
}

const Voices = () => (
  <Section name="Кто говорит" about="Реплики персонажей и подсказки стола различаются с первого взгляда.">
    <Samples>
      <Sample name="Mentor" when="Кто ведёт урок. Предупреждение стоит под именем.">
        <Mentor face={faceOf('mika')} name="Мика" />
        <Mentor face={faceOf('goro')} name="Горо" warning="Осторожно" />
      </Sample>
      <Sample name="Bubble" when="Говорит персонаж.">
        <Bubble>Прошу. Чёрные ваши.</Bubble>
      </Sample>
      <Sample name={'Bubble tone="tip"'} when="Подсказывает стол, а не соперник.">
        <Bubble tone="tip">Посмотрите на левый верхний угол.</Bubble>
      </Sample>
      <Sample name={'Bubble tone="idle"'} when="Соперник молчит или думает.">
        <Bubble tone="idle">Мика думает</Bubble>
      </Sample>
    </Samples>
  </Section>
)

const Answers = () => (
  <Section name="Ответы и ход дела">
    <Samples>
      <Sample name="NoteBox" when="Ответ урока: пояснение, удача или ошибка.">
        <div className={styles['notes']}>
          <NoteBox>Нажмите на пункт.</NoteBox>
          <NoteBox tone="ok">Верно, камень снят.</NoteBox>
          <NoteBox tone="bad">Здесь у камня нет дыханий.</NoteBox>
          <NoteBox small>Мелкое пояснение в карточке.</NoteBox>
        </div>
      </Sample>
      <Sample name="Rank" when="Ступень навыка. Последний камень кладут за свою партию.">
        <div className={styles['ranks']}>
          <Rank label="Ступень 0 из 4" level={0} max={4} />
          <Rank label="Ступень 1 из 4, до второй меньше половины" level={1} max={4} part={0.4} />
          <Rank label="Ступень 3 из 4" level={3} max={4} />
          <Rank label="Ступень 4 из 4" level={4} max={4} />
        </div>
      </Sample>
      <Sample name="StepDots" when="Какой шаг урока идёт и сколько осталось.">
        <Steps />
      </Sample>
      <Sample name="StoneDot" when="Чей цвет и чей ход, прямо в строке.">
        <StoneDot color="B" />
        <StoneDot color="W" />
        <StoneDot color="accent" />
      </Sample>
    </Samples>
  </Section>
)

function Erase() {
  const [isAsked, setAsked] = useState(true)
  const hide = () => setAsked(false)
  if (!isAsked) return <Button onClick={() => setAsked(true)}>Начать счёт заново</Button>
  return (
    <Confirm
      title="Начать счёт заново?"
      text="Все партии сотрутся."
      yes="Стереть партии"
      no="Отмена"
      onYes={hide}
      onNo={hide}
    />
  )
}

function Steps() {
  const [at, setAt] = useState(2)
  return (
    <div className={styles['steps']}>
      <StepDots label={`Шаг ${at + 1} из 7`} at={at} count={7} />
      <Button onClick={() => setAt((at + 1) % 7)}>Дальше</Button>
    </div>
  )
}
