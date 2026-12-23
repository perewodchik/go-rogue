// Слои из docs/architecture/README.md: зависеть можно только от того, что ниже.
const pkg = (name) => `^packages/${name}/`
const web = (name) => `^apps/web/src/${name}/`
const forbid = (name, from, to, comment) => ({ name, severity: 'error', comment, from, to })

/** Пакету можно только перечисленное. */
const packageMayUse = (name, allowed) =>
  forbid(
    `package-${name}`,
    { path: pkg(name), pathNot: ['/build/', '/check/', '\\.test\\.tsx?$', '\\.stories\\.tsx$'] },
    { path: '^(packages|apps)/', pathNot: [name, ...allowed].map(pkg) },
    `packages/${name} может зависеть только от: ${allowed.join(', ') || 'ничего'}`,
  )

/** Слою приложения нельзя перечисленное. */
const webMayNotUse = (name, upper) =>
  forbid(
    `web-${name}`,
    { path: web(name) },
    { path: upper.map(web) },
    `${name} не знает о: ${upper.join(', ')}`,
  )

module.exports = {
  forbidden: [
    forbid('no-circular', {}, { circular: true }, 'Кругов нет'),
    forbid('no-unresolved', {}, { couldNotResolve: true }, 'Файл не найден'),
    packageMayUse('go', []),
    packageMayUse('engine', ['go']),
    packageMayUse('board', ['go']),
    packageMayUse('ui', []),
    packageMayUse('content', ['go']),
    packageMayUse('i18n', []),
    packageMayUse('protocol', ['go']),
    webMayNotUse('platform', ['model', 'nav', 'table', 'features', 'app']),
    webMayNotUse('model', ['nav', 'table', 'features', 'app']),
    webMayNotUse('nav', ['model', 'table', 'features', 'app']),
    webMayNotUse('table', ['features', 'app']),
    webMayNotUse('features', ['app']),
    forbid(
      'server',
      { path: '^apps/server/', pathNot: '\\.test\\.ts$' },
      { path: '^(packages|apps)/', pathNot: ['^apps/server/', pkg('protocol'), pkg('engine'), pkg('go')] },
      'Сервер знает только protocol, engine и go',
    ),
    forbid(
      'feature-to-feature',
      { path: '^apps/web/src/features/([^/]+)/' },
      { path: '^apps/web/src/features/', pathNot: '^apps/web/src/features/$1/' },
      'Экран не импортирует другой экран: просите app открыть занятие',
    ),
    forbid(
      'feature-only-index',
      { path: '^apps/web/src/', pathNot: '^apps/web/src/features/' },
      { path: '^apps/web/src/features/[^/]+/', pathNot: '^apps/web/src/features/[^/]+/index\\.tsx?$' },
      'Снаружи виден только index.ts',
    ),
    forbid(
      'layer-only-index',
      { path: '^apps/web/src/([^/]+)/' },
      { path: '^apps/web/src/(model|nav|table|platform)/', pathNot: ['^apps/web/src/$1/', '/index\\.tsx?$'] },
      'Снаружи виден только index.ts',
    ),
    forbid(
      'package-only-index',
      { path: '^(?:packages|apps)/([^/]+)/' },
      {
        path: '^packages/',
        pathNot: ['^packages/$1/', '^packages/[^/]+/src/(index|worker|[a-z]+/index)\\.tsx?$', '\\.css$'],
      },
      'Снаружи виден только index.ts',
    ),
    forbid(
      'showcase',
      { path: '^(apps/web|packages)/' },
      { path: '^apps/showcase/' },
      'Приложение не знает о витрине',
    ),
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(node_modules|dist)/' },
    tsConfig: { fileName: 'tsconfig.web.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.json', '.css'],
    },
  },
}
