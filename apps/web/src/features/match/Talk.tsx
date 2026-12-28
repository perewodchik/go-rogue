// Подсчёт, итог и разбор: то, что пишет сценарий.
import { Button, cx, NoteBox, Portrait } from '@tropa/ui'
import { useStore } from 'zustand'
import { faceOf } from '../../model/index.ts'
import { Act, GoButton, StageKeys, type SheetContent } from '../../table/index.ts'
import type { Match } from './match.ts'
import styles from './Result.module.css'

interface TalkProps {
  match: Match
  content: SheetContent
}
export function Talk({ match, content }: TalkProps) {
  const { title, body, note, act, stone, foot, after } = content
  const { under, parting } = useStore(match.state)
  const words = (
    <>
      {title && <h2>{title}</h2>}
      {match.ending && under[0] && <p className={styles['sum']}>{under.join(' · ')}</p>}
      {body && <p>{body}</p>}
      {note && <NoteBox small>{note}</NoteBox>}
      {act && <Act stone={stone}>{act}</Act>}
      {foot?.(match.desk.choose)}
      {parting && <p className={styles['parting']}>{parting}</p>}
    </>
  )
  if (!after) return <div className={styles['words']}>{words}</div>
  if (foot) return <div className={cx(styles['words'], styles['score'])}>{words}</div>
  return (
    <div className={cx(styles['words'], styles['noScore'])}>
      <Portrait {...faceOf(match.rival)} />
      <div className={styles['told']}>{words}</div>
    </div>
  )
}

export function TalkKeys({ match: { desk }, content }: TalkProps) {
  const { go, onward, alt, isBusy, after } = content
  if (!go && !alt) return null
  return (
    <>
      {after?.(desk.choose)}
      <StageKeys>
        {alt && (
          <Button disabled={isBusy} onClick={() => desk.choose('alt')}>
            {alt}
          </Button>
        )}
        {go && <GoButton go={go} onward={onward} isBusy={isBusy} choose={desk.choose} />}
      </StageKeys>
    </>
  )
}
