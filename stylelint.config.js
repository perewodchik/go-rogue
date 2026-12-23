// Проверка стилей. Запрет чисел мимо переменных включает шаг 3.1, когда величины получат имена.
export default {
  rules: {
    'color-no-invalid-hex': true,
    'property-no-unknown': true,
    'unit-no-unknown': true,
    'block-no-empty': true,
    'declaration-block-no-duplicate-properties': [true, { ignore: ['consecutive-duplicates'] }],
    'no-duplicate-selectors': true,
  },
}
