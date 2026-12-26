// Курс «Первые 20 ходов»: оглавление, а по адресу занятия само занятие.
import { useI18n } from '@tropa/i18n'
import { Banner, ButtonLink, Card, Icon, Page } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { LessonPage } from './LessonPage.tsx'
import { Lessons } from './Lessons.tsx'
import { LESSONS } from './lessons/index.ts'
import { toCourse, toDrills } from './links.ts'
import { nextIn } from './progress.ts'
import styles from './course.module.css'

/** lesson из адреса. Незнакомое открывает оглавление. */
export function CourseScreen({ lesson }: { lesson?: string | undefined }) {
  const at = LESSONS.findIndex(({ id }) => id === lesson)
  return <Page className={styles['course']}>{at < 0 ? <Contents /> : <LessonPage at={at} />}</Page>
}

function Contents() {
  const { t } = useI18n()
  const state = useSaved()
  const next = nextIn(state)
  const main = next ?? LESSONS[0]!
  return (
    <>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Задачи')}
      </a>
      <Banner>
        <div>
          <h1>{t('Первые 20 ходов')}</h1>
          <p>{t('Как начать партию на большой доске. Шесть занятий, в каждом теория и практика.')}</p>
        </div>
        <ButtonLink variant="primary" {...toCourse(main.id)}>
          {next ? t('Занятие {n}', { n: LESSONS.indexOf(main) + 1 }) : t('Повторить с начала')}
        </ButtonLink>
      </Banner>
      <Card>
        <h2>{t('Занятия курса')}</h2>
        <p className={styles['about']}>{t('Лучше проходить по порядку, но открыть можно любое.')}</p>
        <Lessons />
      </Card>
      <p className={styles['source']}>
        {t(
          'Цены ходов посчитала программа KataGo. Партии и подсчёты по ним: Joe’s Go Database. Мысль о расстояниях между камнями: книга Shape Up!, Чарльз Мэттьюс и Ким Сон Джун.',
        )}
      </p>
    </>
  )
}
