import { type Token, tokens } from '@tropa/ui/catalog'
import { cx } from '@tropa/ui'
import { Copy } from '../parts/Copy.tsx'
import { Section } from '../parts/Section.tsx'
import styles from './text.module.css'

/** Настоящие надписи игры. Новому размеру подойдёт последняя. */
const WORDS: Record<string, string> = {
  '--t-caption': 'Последний ход: C4',
  '--t-small': 'Прошли уроки темы, задач ещё не решали',
  '--t-ui': 'Попросить подсказку',
  '--t-body': 'Свободные пункты рядом с камнем это его дыхания',
  '--t-lead': 'Прошу за доску. Чёрные ваши',
  '--t-title-s': 'Прижать к краю',
  '--t-title-m': 'Лестница силы',
  '--t-title-l': 'Бамбуковый храм',
  '--t-title-xl': 'Старый рынок',
  '--t-hero': 'Тропа го',
}
const isTitle = ({ name }: Token) => /title|hero/.test(name)

export function TextPage() {
  return (
    <>
      <div className={styles['fonts']}>
        <Section name="Rubik" about="Заголовки. Всегда 800, буквы чуть теснее.">
          <p className={styles['big']}>Аа Гг Кк Щщ</p>
          <p className={styles['letters']}>АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ 0123456789</p>
        </Section>
        <Section name="Nunito" about="Всё остальное: текст 600, подписи 700, кнопки 800.">
          <p className={cx(styles['big'], styles['plain'])}>Аа Гг Кк Щщ</p>
          <p className={styles['weights']}>
            <span>Камень без дыханий снимают</span>
            <span>Камень без дыханий снимают</span>
            <span>Камень без дыханий снимают</span>
          </p>
        </Section>
      </div>
      <Section name="Размеры" about="Каждая строка набрана своим размером. Крупнее только название района на тропе: 60.">
        <ol className={styles['sizes']}>
          {tokens('t')
            .toReversed()
            .map((token) => (
              <li key={token.name}>
                <p
                  className={cx(isTitle(token) && styles['title'])}
                  style={{ fontSize: `var(${token.name})` }}
                >
                  {WORDS[token.name] ?? 'Камень остаётся на доске'}
                </p>
                <span>
                  <Copy text={`var(${token.name})`}>
                    <code>{token.name.slice(4)}</code>
                  </Copy>{' '}
                  {parseInt(token.value)}
                  <small>{token.note}</small>
                </span>
              </li>
            ))}
        </ol>
      </Section>
      <Section
        name="Три языка"
        about="Китайский рисует шрифт самого устройства: свой весил бы несколько мегабайт. Место под надпись берите с запасом."
      >
        <div className={styles['langs']}>
          <Speech lang="ru" title="Обратный захват" text="Отдайте камень, чтобы снять больше." act="Дальше" />
          <Speech lang="en" title="Snapback" text="Give up a stone to capture more." act="Continue" />
          <Speech lang="zh-CN" title="倒扑" text="先送吃一子，再吃回更多。" act="继续" />
        </div>
      </Section>
    </>
  )
}

function Speech({ lang, title, text, act }: { lang: string; title: string; text: string; act: string }) {
  return (
    <div lang={lang}>
      <h3>{title}</h3>
      <p>{text}</p>
      <b>{act}</b>
    </div>
  )
}
