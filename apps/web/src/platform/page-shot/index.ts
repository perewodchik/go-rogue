// Снимок страницы для замечания.
// Не попадают: всё с data-noshot, имя и логин, поля с паролем и картинки, которые нельзя прочитать.
export { type PageError, pageErrors, watchErrors } from './page-errors.ts'
export { type Hide, hideNames } from './privacy.ts'
export { canShootScreen, shootScreen } from './screen.ts'
export { type FreshShot, type PageShot, shootPage, warmUp } from './shoot.ts'
