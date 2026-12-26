import { useI18n } from '@tropa/i18n'
import { cx, NoteBox } from '@tropa/ui'
import { FigureBoard } from './FigureBoard.tsx'
import type { Lesson } from './lessons/index.ts'
import styles from './course.module.css'

/** Главы занятия: слова, доски и мысль, с которой уходят. В конце частые ошибки. */
export function Theory({ lesson: { chapters, mistakes } }: { lesson: Lesson }) {
  const { t } = useI18n()
  return (
    <div className={styles['theory']}>
      {chapters.map(({ title, text, terms, blocks, rule }, i) => (
        <section key={title}>
          <header>
            <h2>{`${i + 1}. ${t(title)}`}</h2>
            <Paragraphs text={text} />
            {terms && <Terms list={terms} />}
          </header>
          {blocks.map(({ title, tone, text, figure }) => (
            <div key={title} className={styles['row']}>
              <h3 className={cx(tone && styles[tone])}>{t(title)}</h3>
              <FigureBoard figure={figure} />
              <div>
                <Paragraphs text={text} />
              </div>
            </div>
          ))}
          <NoteBox>{t(rule)}</NoteBox>
        </section>
      ))}
      <section>
        <h2>{t('Частые ошибки')}</h2>
        <Terms list={mistakes} />
      </section>
    </div>
  )
}

function Terms({ list }: { list: [word: string, meaning: string][] }) {
  const { t } = useI18n()
  return (
    <dl>
      {list.map(([word, meaning]) => (
        <div key={word}>
          <dt>{t(word)}</dt>
          <dd>{t(meaning)}</dd>
        </div>
      ))}
    </dl>
  )
}

function Paragraphs({ text }: { text: string[] }) {
  const { t } = useI18n()
  return text.map((part) => <p key={part}>{t(part)}</p>)
}
