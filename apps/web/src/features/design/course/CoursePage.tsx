// Черновик курса: список занятий и одно занятие целиком. В игре его пока нет.
import { Banner, Button, cx, NoteBox } from '@tropa/ui'
import { useRef } from 'react'
import { Section } from '../parts/Section.tsx'
import styles from './course.module.css'
import { FigureBoard } from './FigureBoard.tsx'
import { CHAPTERS, LEAD, LESSONS } from './lesson.ts'
import { CHECKS, MISTAKES } from './practice-tasks.ts'
import { Practice } from './Practice.tsx'

/** Какое занятие показано целиком, считая с нуля. */
const SHOWN = 2

export function CoursePage() {
  const lesson = useRef<HTMLDivElement>(null)
  return (
    <>
      <Banner>
        <div>
          <h2>Первые 20 ходов</h2>
          <p>Как начать партию на большой доске. Шесть занятий, в каждом теория и практика.</p>
        </div>
        <Button variant="primary" onClick={() => lesson.current!.scrollIntoView({ block: 'start' })}>
          {`Открыть занятие ${SHOWN + 1}`}
        </Button>
      </Banner>
      <Section name="Занятия курса" about="Проходят по порядку. Третье нарисовано ниже целиком.">
        <Lessons />
      </Section>
      <div ref={lesson} className={styles['lesson']}>
        <Section name={LESSONS[SHOWN]!.title} about={LEAD}>
          <Theory />
        </Section>
      </div>
      <Section name="Проверьте себя" about="Четыре позиции. Ходов, которые можно сыграть, часто больше одного.">
        <Practice />
      </Section>
      <Section name="Памятка" about="Она останется в учебнике. Вопросы задают по порядку, сверху вниз.">
        <ol className={styles['checks']}>
          {CHECKS.map(([ask, answer]) => (
            <li key={ask}>
              <b>{ask}</b>
              <p>{answer}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  )
}

const Lessons = () => (
  <ol className={styles['lessons']}>
    {LESSONS.map(({ title, about }, i) => (
      <li key={title} className={cx(i < SHOWN && styles['done'], i === SHOWN && styles['now'])}>
        <h3>{title}</h3>
        <p>{about}</p>
      </li>
    ))}
  </ol>
)

const Theory = () => (
  <div className={styles['theory']}>
    {CHAPTERS.map(({ title, text, terms, blocks, rule }, i) => (
      <section key={title}>
        <header>
          <h3>{`${i + 1}. ${title}`}</h3>
          <Paragraphs text={text} />
          {terms && (
            <dl>
              {terms.map(([word, meaning]) => (
                <div key={word}>
                  <dt>{word}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          )}
        </header>
        {blocks.map(({ title, tone, text, figure }) => (
          <div key={title} className={styles['row']}>
            <h4 className={cx(tone && styles[tone])}>{title}</h4>
            <FigureBoard figure={figure} />
            <div>
              <Paragraphs text={text} />
            </div>
          </div>
        ))}
        <NoteBox>{rule}</NoteBox>
      </section>
    ))}
    <section>
      <h3>Частые ошибки</h3>
      <dl>
        {MISTAKES.map(([mistake, better]) => (
          <div key={mistake}>
            <dt>{mistake}</dt>
            <dd>{better}</dd>
          </div>
        ))}
      </dl>
    </section>
  </div>
)

const Paragraphs = ({ text }: { text: string[] }) => text.map((part) => <p key={part}>{part}</p>)
