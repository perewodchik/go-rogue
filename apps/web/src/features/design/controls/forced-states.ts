// Показывает кнопку «под пальцем», когда её никто не трогает. Настоящие правила :hover, :active
// и :focus-visible повторяются для содержимого [data-look]: поменяли стиль кнопки, и таблица изменилась сама.
import { useLayoutEffect } from 'react'

const STATES = [
  ['hover', ':hover'],
  ['press', ':active'],
  ['focus', ':focus-visible'],
] as const
export type Look = (typeof STATES)[number][0]

function copies(rules: CSSRuleList): string[] {
  return [...rules].flatMap((rule) => {
    if (rule instanceof CSSMediaRule)
      return matchMedia(rule.conditionText).matches ? copies(rule.cssRules) : []
    // Рамку прячут от тех, кто водит мышью: в таблице её как раз надо показать.
    if (!(rule instanceof CSSStyleRule) || rule.selectorText.includes('data-keys')) return []
    return STATES.filter(([, state]) => rule.selectorText.includes(state)).map(([look, state]) => {
      const target = `:is([data-look~='${look}'] :is(button, a, input))`
      return `${rule.selectorText.replaceAll(state, target)} { ${rule.style.cssText} }`
    })
  })
}

function rulesOf(sheet: CSSStyleSheet): string[] {
  try {
    return copies(sheet.cssRules)
  } catch {
    // Страница открыта как файл: свои же стили браузер читать не даёт.
    return []
  }
}

export function useForcedStates(): void {
  useLayoutEffect(() => {
    const forced = new CSSStyleSheet()
    forced.replaceSync([...document.styleSheets].flatMap(rulesOf).join('\n'))
    document.adoptedStyleSheets.push(forced)
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== forced)
    }
  }, [])
}
