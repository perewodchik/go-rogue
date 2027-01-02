import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import type { MovePlayer } from '../player/MovePlayer.ts'
import { MoveArrows, MoveCount } from '../player/MoveArrows.tsx'
import { PlayerBar } from '../player/PlayerBar.tsx'
import type { Block } from './reading.ts'
import styles from './ReadingPage.module.css'

interface ReadingBlockProps {
  block: Block
  player: MovePlayer | null
  onTouch?: ((player: MovePlayer) => void) | undefined
  isSketch?: boolean | undefined
}
/** Подзаголовок и доска с ходами, а слова о ней идут следом своими кусками. */
export function ReadingBlock({ block, player, onTouch, isSketch }: ReadingBlockProps) {
  const { t } = useI18n()
  const { title, ask, verdict, isMistake, isGlued, isCard, text } = block
  if (isCard) return <Card block={block} player={player} onTouch={onTouch} isSketch={isSketch} />
  return (
    <div
      className={cx(styles['piece'], isMistake && styles['mistake'], isGlued && styles['glued'])}
      {...(player && { 'data-board': '' })}
      {...(isGlued && { 'data-glued': '' })}
    >
      {title && <h2>{t(title)}</h2>}
      {ask && <p className={styles['ask']}>{t(ask)}</p>}
      {verdict && verdict !== 'only' && (
        <h3 className={styles[verdict]}>
          <Icon name={verdict === 'good' ? 'tick' : 'close'} />
          {verdict === 'good' ? t('Так') : t('Не так')}
        </h3>
      )}
      {player && (
        <Figure block={block} player={player} onTouch={() => onTouch?.(player)} isSketch={isSketch} />
      )}
      {text && <p>{t(text)}</p>}
    </div>
  )
}

/** Строка памятки: маленькая доска, рядом название и слова. */
function Card({ block, player, onTouch, isSketch }: ReadingBlockProps) {
  const { t } = useI18n()
  const { title, text, number, verdict } = block
  return (
    <div className={cx(styles['piece'], styles['card'])} {...(player && { 'data-card': '' })}>
      {player && (
        <div onPointerDown={() => onTouch?.(player)}>
          <DiagramBoard
            player={player}
            diagram={block.diagram!}
            className={styles['live']}
            isSketch={isSketch}
            onClick={player.toggle}
          />
        </div>
      )}
      <div>
        {number && <i>{number}</i>}
        {title && (
          <h2>
            {verdict && (
              <span
                className={styles[verdict]}
                role="img"
                aria-label={verdict === 'good' ? t('Так') : t('Не так')}
              >
                <Icon name={verdict === 'good' ? 'tick' : 'close'} />
              </span>
            )}
            {t(title)}
          </h2>
        )}
        {text && <p>{t(text)}</p>}
        {player && <PlayerBar player={player} place="tiny" />}
      </div>
    </div>
  )
}

interface FigureProps {
  block: Block
  player: MovePlayer
  onTouch(): void
  isSketch: boolean | undefined
}
function Figure({ block, player, onTouch, isSketch }: FigureProps) {
  const { t } = useI18n()
  const hasMoves = player.count > 0
  return (
    <figure
      className={cx(hasMoves && styles['played'])}
      {...(hasMoves && {
        ...{ role: 'group', 'aria-label': t('Ходы на доске') },
        ...{ onPointerDown: onTouch, onFocus: onTouch },
      })}
    >
      <DiagramBoard
        player={player}
        diagram={block.diagram!}
        className={cx(styles['board'], hasMoves && styles['live'])}
        isSketch={isSketch}
        {...(hasMoves && { onClick: player.toggle })}
      />
      {(block.caption || hasMoves) && (
        <figcaption>
          {block.caption && <b>{t(block.caption)}</b>}
          {hasMoves && <MoveCount player={player} />}
        </figcaption>
      )}
      {hasMoves && <MoveArrows player={player} />}
    </figure>
  )
}
