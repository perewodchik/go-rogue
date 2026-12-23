// Проверка стилей. Величины берём по именам из packages/ui/src/tokens: число мимо шкалы не пройдёт.
const length = /\d*\.?\d+px/
const named = 'Возьмите величину по имени из packages/ui/src/tokens'

export default {
  ignoreFiles: ['**/dist/**', '**/node_modules/**'],
  reportDescriptionlessDisables: false,
  reportNeedlessDisables: true,
  rules: {
    'color-no-invalid-hex': true,
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
    'unit-no-unknown': true,
    'block-no-empty': true,
    'declaration-block-no-duplicate-properties': [true, { ignore: ['consecutive-duplicates'] }],
    'no-duplicate-selectors': true,
    'color-no-hex': [true, { message: 'Цвет берётся из темы. Свой цвет бывает только у рисунка' }],
    'declaration-property-value-disallowed-list': [
      {
        '/^font(-size)?$/': [length],
        '/radius$/': [length],
        'z-index': [/\d/],
        '/^(transition|animation)/': [/\d\.?m?s\b/],
        // От 44 px это уже размеры раскладки, а не отступы.
        '/^(padding|margin|gap|row-gap|column-gap)/': [/(^|[\s(-])(\d|[1-3]\d|4[0-3])px/],
      },
      { message: named },
    ],
  },
  overrides: [
    {
      files: ['packages/ui/src/tokens/*.css'],
      rules: { 'color-no-hex': null },
    },
    {
      // Доска и сцены это рисунок со своими цветами. Дизайн-систему пакет не знает.
      files: ['packages/board/**/*.css'],
      rules: { 'color-no-hex': null, 'declaration-property-value-disallowed-list': null },
    },
  ],
}
