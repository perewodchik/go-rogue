import {
  type DistrictId,
  districts,
  people,
  type PersonId,
  type SkipLevel,
  stories,
  type StoryAnswer,
} from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { applyTheme, Button, cx, multiply } from '@tropa/ui'
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  artUrl,
  findStep,
  finishStep,
  getSaved,
  isDone,
  skipTo,
  talkMark,
  trailTheme,
  useIsNight,
  usePlayerName,
} from '../../model/index.ts'
import { close, markFresh, open, paintAs, useEscape } from '../../nav/index.ts'
import { OptionList } from '../../table/index.ts'
import { type Beat, nextBeat, startStory, type StoryState } from './story.ts'
import styles from './StoryScreen.module.css'

/** Верхний край рисунка места: в этот цвет красится строка с часами. */
const SKY: Record<DistrictId, string> = {
  tea: '#F7E8D3',
  market: '#D7EBE9',
  temple: '#C9E5D3',
  port: '#FBDFC7',
  school: '#EFD0D5',
  salon: '#14243E',
  hall: '#25304D',
}

const isTalk = (step: string): boolean => findStep(step)?.kind === 'duel'

/** Сцену дошли до конца или пропустили. level: игрок сказал, что уже умеет. */
function finish(step: string, level: SkipLevel | null): void {
  if (isTalk(step)) {
    // Поговорили, и сразу за доску.
    finishStep(talkMark(step))
    return open({ kind: 'step', step })
  }
  if (!level && !isDone(getSaved(), step)) markFresh(step)
  finishStep(step)
  if (level) skipTo(level)
  close({ screen: 'trail' })
}

/** Место на весь экран, говорящий крупно, одна реплика за раз. */
export function StoryScreen({ step }: { step: string }) {
  const { t } = useI18n()
  const story = stories[step]!
  const [state, setState] = useState<StoryState>(() => startStory(story))
  const { beat, cast, speaker } = state
  const isNight = useIsNight()
  const stage = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Сцена идёт на тропе: у места своё время суток и при тёмной теме.
    const theme = trailTheme(story.place, isNight)
    applyTheme(theme, stage.current!)
    paintAs(story.place, theme.dusk ? multiply(SKY[story.place], theme.dusk) : SKY[story.place])
  }, [story, isNight])
  // Escape закрывает сцену, но пройденной её не считает.
  useEscape(() => close({ screen: 'trail' }))
  const go = (answer?: StoryAnswer) => {
    const next = nextBeat(story, state, answer)
    if (next.beat) setState(next)
    else finish(step, next.level)
  }
  const { picture } = districts.find(({ id }) => id === story.place)!
  return (
    <div ref={stage} className={styles['stage']}>
      <div className={styles['background']} style={{ backgroundImage: `url("${artUrl(picture)}")` }} />
      <button type="button" className={styles['skip']} onClick={() => finish(step, null)}>
        {t('Пропустить')}
      </button>
      <Cast cast={cast} speaker={speaker} />
      {beat && <Speech beat={beat} last={isTalk(step) ? t('За доску') : t('В путь')} onNext={go} />}
    </div>
  )
}

/** Первый говорящий слева, второй справа; третий сменяет прежнего на своей стороне. */
function Cast({ cast, speaker }: { cast: PersonId[]; speaker: PersonId | null }) {
  const { t } = useI18n()
  const onSide = (parity: number): PersonId | undefined => {
    const group = cast.filter((_, i) => i % 2 === parity)
    return speaker && group.includes(speaker) ? speaker : group.at(-1)
  }
  const slots: [PersonId | undefined, 'left' | 'right'][] = [
    [onSide(0), 'left'],
    [onSide(1), 'right'],
  ]
  return (
    <div>
      {slots.map(
        ([who, side]) =>
          who && (
            <img
              key={who}
              className={cx(styles[side], who !== speaker && styles['quiet'])}
              src={artUrl(who)}
              alt={t(people[who].name)}
            />
          ),
      )}
    </div>
  )
}

interface SpeechProps {
  beat: Beat
  /** Кнопка на последней реплике. */
  last: string
  onNext(answer?: StoryAnswer): void
}
function Speech({ beat, last, onNext }: SpeechProps) {
  const { t } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const own = usePlayerName()
  useEffect(() => box.current!.querySelector('button')!.focus({ preventScroll: true }), [beat])
  if (beat.kind === 'question')
    return (
      <div ref={box} className={styles['speech']} aria-live="polite">
        <b className={cx(styles['name'], styles['you'])}>{own}</b>
        <OptionList
          className={styles['options']}
          options={beat.answers.map((answer) => t(answer.say))}
          onChoose={(i) => onNext(beat.answers[i])}
        />
      </div>
    )
  const { name, color } = people[beat.who]
  return (
    <div ref={box} className={styles['speech']} aria-live="polite">
      <b className={styles['name']} style={{ '--name': color } as CSSProperties}>
        {t(name)}
      </b>
      <p>{t(beat.text)}</p>
      <Button variant="primary" onClick={() => onNext()}>
        {beat.last ? last : t('Дальше')}
      </Button>
    </div>
  )
}
