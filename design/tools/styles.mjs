export const styles = [
  {
    id: 'A', slug: 'anime', name: 'Вечернее аниме',
    pitch: 'Телеаниме рубежа 2000-х: живые герои, провинциальный город, тёплый свет из окон. Ближе всего к ощущению «Хикару и го».',
    risk: 'Нужно много рисунков персонажей в одном стиле.',
    prompt: `Hand-painted Japanese TV animation from around 2000. Characters are cel-shaded with clean dark-brown ink lines of slightly uneven weight and exactly two tones per colour: base and shadow. Backgrounds are opaque gouache paintings with visible brushwork: a small present-day provincial town in early evening after rain, wet asphalt, overhead wires, lit shop windows. Faces are natural and individual, with modest eyes and real age differences.
Palette: dusk teal #2F5560, wet slate #3B4650, window amber #E9A44C, brick red #B4483A, warm off-white #EFE8DA.
Interface: flat matte panels in deep slate #26323A with off-white text, 8 px corner radius, separated from the art by a plain edge. The main button is solid amber with dark text. Typeface: a sturdy humanist sans-serif with Cyrillic, regular and bold only.
Go board: honey-coloured kaya wood painted in gouache, thin dark lines, slate-black and shell-white stones with one small soft highlight.`,
  },
  {
    id: 'B', slug: 'hanga', name: 'Ночная гравюра',
    pitch: 'Цветная гравюра на дереве: дождь, снег, фонари, глубокий синий. Самый спокойный и цельный вариант, доска читается лучше всего.',
    risk: 'Эмоции героев сдержаннее, чем в аниме.',
    prompt: `Early twentieth-century Japanese landscape woodblock print. Flat areas of water-based pigment, fine carved key lines in dark indigo, smooth hand-wiped tonal gradation only in sky and water, faint horizontal wood grain and slightly soft paper texture across every colour. Compositions are quiet, with one light source and large calm areas. People are drawn with the same carved line, simplified folds and restrained, individual faces.
Palette: night indigo #1F3350, rain blue #55748C, lantern orange #DE8B3C, pine green #35564A, snow grey #DDE1DF, ink #17202B.
Interface: panels are flat printed colour blocks in indigo or snow grey with square corners and a single thin key line. The main button is a solid lantern-orange block with ink text. Typeface: a calm low-contrast serif with Cyrillic for headings and a plain sans-serif for everything else.
Go board: flat ochre block with subtle printed wood grain, crisp indigo lines, stones as clean flat discs with a carved outline.`,
  },
  {
    id: 'C', slug: 'diorama', name: 'Бумажная диорама',
    pitch: 'Город собран из бумаги, дерева и ткани, как макет на столе. Уютно, камни хочется потрогать.',
    risk: 'Дороже всего в производстве: сцены придётся собирать или рендерить в 3D.',
    prompt: `Photograph of a handmade miniature diorama. Buildings, trees and people are made of cut and folded matte paper, balsa wood, felt and thread, with visible paper edges, small glue seams and slightly imperfect cuts. Macro lens, shallow depth of field on the scenery, a single warm practical lamp and soft cool fill. Figures have simple carved wooden heads with a few painted facial features and distinct silhouettes and clothing.
Palette: undyed wood #C89B66, moss felt #66764B, faded denim #58718A, persimmon #D4683A, lamp cream #F2DFBC, charcoal #2E2B29.
Interface: overlaid sharp and flat, not photographed: plain charcoal panels with cream text and 12 px corner radius. The main button is solid persimmon with cream text. Typeface: a friendly rounded geometric sans-serif with Cyrillic, medium and bold.
Go board: a real solid-wood board seen exactly from above, real slate and shell stones with short soft contact shadows.`,
  },
  {
    id: 'D', slug: 'pixel', name: 'Пиксельная ночь',
    pitch: 'Подробный пиксель-арт с ночным городом. Лучше всего подходит к имени go-rogue и режиму «Поход».',
    risk: 'Мелкий текст и доска 19×19 должны оставаться чёткими, поэтому они рисуются не пикселями.',
    prompt: `Detailed 2D pixel art in the spirit of late 32-bit console adventure games. One consistent pixel grid across the whole scene, hand-placed clusters, limited dithering, dark selective outlines. Rain-soaked town at night with vending machines, laundry on balconies, a tram line and light pooled under street lamps. Characters are expressive sprites, and close-ups are large pixel portraits on the same grid.
Palette, 24 colours built around: midnight #161B33, plum #4A3358, sea green #2F7F79, lamp yellow #F2C14E, coral #E0604C, pale mint #D6E8D8.
Interface: solid midnight panels with a two-pixel pale border and square corners. The main button is solid lamp yellow with midnight text. Headings use a large pixel typeface with Cyrillic. All text smaller than a heading uses a crisp modern sans-serif for legibility.
Go board: drawn smooth at full resolution, not pixelated, with a flat warm wood tone, thin exact lines and clean round stones. Only its frame is pixel art.`,
  },
  {
    id: 'E', slug: 'manga', name: 'Манга с одной краской',
    pitch: 'Чёрно-белая страница и один красный цвет. Самый смелый вариант, рифмуется с чёрными и белыми камнями.',
    risk: 'Меньше уюта. Белый экран вечером яркий, понадобится тёмная версия.',
    prompt: `Printed black-and-white manga page with one spot colour. Confident pen-and-brush linework, solid blacks, mechanical halftone screentone in two densities, generous empty white. Panels are used only where the layout asks for them. Characters have individual faces, natural proportions and strong poses. Backgrounds are precise ink drawings of a real present-day town: shutters, bicycles, kettles, stairwells.
Palette: paper white #F6F6F3, ink black #111111, light tone grey #C9C9C6, vermilion #D93A25. Vermilion appears only on the main button and on the single most important mark in the image.
Interface: white panels with a 2 px black outline and square corners, black text. The main button is solid vermilion with white text. Typeface: a condensed bold grotesque with Cyrillic for headings and a neutral grotesque for everything else.
Go board: white paper surface with thin black lines, solid black stones and white stones with a firm black outline.`,
  },
]
