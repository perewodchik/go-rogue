import { useI18n } from '@tropa/i18n'
import { Card, Icon } from '@tropa/ui'
import styles from './FoxPane.module.css'

/** Что знать о пароле и как завести аккаунт. */
export function BeforeLogin() {
  const { t } = useI18n()
  return (
    <>
      <Hint
        title={t('Прежде чем входить')}
        lines={[
          [
            t('Возьмите отдельный аккаунт'),
            t('По правилам Fox играть можно только в их программе. За игру отсюда аккаунт могут закрыть.'),
          ],
          [
            t('Пароль только для Fox'),
            t('Fox передаёт его почти без защиты. Не берите пароль, который стоит где-то ещё.'),
          ],
          [
            t('Где он хранится'),
            t(
              'На нашем сервере, зашифрованным, а ключ только в этом браузере. Если не запоминать, пароль сотрётся после выхода.',
            ),
          ],
        ]}
      />
      <Hint
        isFolded
        title={t('Как завести аккаунт')}
        lines={[
          [
            t('На сайте Fox'),
            t('Страница на китайском. Заполняйте поля сверху вниз, порядок такой же, как здесь.'),
          ],
          [t('Имя и имя латиницей'), t('От 3 до 10 знаков.')],
          [
            t('Почта и код'),
            t(
              'Подойдёт Gmail, Outlook, Hotmail, Yahoo, iCloud или Naver. Код придёт письмом после проверки, что вы не робот.',
            ),
          ],
          [t('Пароль два раза'), t('От 6 до 15 знаков, с буквой и цифрой.')],
          [t('Ваша сила'), t('Сразу стоит 3 дан, поменяйте на свою: 级 это кю, 段 это дан.')],
        ]}
      />
    </>
  )
}

/** Чего ждать от поиска и партии. */
export function HowItGoes({ isOpen }: { isOpen?: boolean | undefined }) {
  const { t } = useI18n()
  return (
    <Hint
      isFolded={!isOpen}
      title={t('Как это проходит')}
      lines={[
        [
          t('Соперника выбирает Fox'),
          t('Цвет, фору и коми тоже назначает он. Если за минуту никого нет, поиск остановится.'),
        ],
        [
          t('Партия начинается сразу'),
          t('Доска откроется сама, и часы уже идут. Уйдёте с этой страницы, поиск прекратится.'),
        ],
        [
          t('Если пропала связь'),
          t('Вернём вас в партию сами. Закрыли страницу? Откройте Fox снова, но помните: часы идут.'),
        ],
        [t('Чего здесь нет'), t('Чата. Написать сопернику можно только в программе Fox.')],
      ]}
    />
  )
}

/** isFolded: сначала виден только заголовок, остальное по нажатию. */
function Hint(props: { title: string; lines: [string, string][]; isFolded?: boolean }) {
  const { title, lines, isFolded } = props
  const list = (
    <dl className={styles['hints']}>
      {lines.map(([name, text]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
  if (!isFolded)
    return (
      <Card className={styles['card']}>
        <h2>{title}</h2>
        {list}
      </Card>
    )
  return (
    <Card>
      <details className={styles['fold']}>
        <summary>
          <h2>{title}</h2>
          <Icon name="next" />
        </summary>
        {list}
      </details>
    </Card>
  )
}
