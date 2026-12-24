import { expect, test } from 'vitest'
import { fixUnits } from './styles.ts'

test('доли окна считаются от настоящего окна, а код картинки остаётся целым', () => {
  expect(fixUnits('height:50vh;width:12.5dvw')).toBe(
    'height:calc(50 * var(--shot-vh));width:calc(12.5 * var(--shot-vw))',
  )
  const picture = 'background:url("data:image/png;base64,iVBOR/5vh+7vw=")'
  expect(fixUnits(`${picture};top:3vh`)).toBe(`${picture};top:calc(3 * var(--shot-vh))`)
})
