# Источники по го

Ветка с материалами для уроков go-rogue. Кода здесь нет, с `main` её не сливать: Vercel скачивал бы эти файлы при каждой сборке.

Скачать и склеить: в `main` выполните `npm run sources`, файлы появятся в `.work/sources`. Вручную: `cat senseis-library.tar.bz2.? > senseis-library.tar.bz2`.

| Файл | Что это | Автор и лицензия | Что изменено |
|---|---|---|---|
| `senseis-library.tar.bz2` | [Официальная копия](https://senseis.xmp.net/?SLSnapshot) Sensei's Library от 21 июля 2026: 26 707 файлов страниц и диаграммы | Участники [Sensei's Library](https://senseis.xmp.net/), [Open Content License 1.0](licenses/senseis-library.txt). Передаётся бесплатно и без гарантий | Ничего, архив только разрезан на куски |
| `jgdb-games.txt.gz` | 323 137 партий 19×19 профессионалов и сильных любителей | [Joe's Go Database](https://pjreddie.com/projects/jgdb/), Joseph Redmon. Автор объявил общественным достоянием | 25.12.2026: из 535 721 записи убраны 212 261 повтор (те же ходы) и 323 пустые. Все партии в одном файле: имя в исходном архиве, табуляция, SGF в одну строку |
| `shape_up_v1.2.pdf` | Shape Up!, книга о формах | Charles Matthews и Seong-June Kim, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Ничего |

Лицензии Sensei's Library и Shape Up! обе требуют отдавать переработку под собой, поэтому в одном уроке их не смешивать.
