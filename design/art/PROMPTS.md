# Рисунки, которых не хватает «Тропе»

39 картинок. Сейчас вместо них стоят векторные рисунки, нарисованные кодом: игра работает и без новых, но Мика, Горо, Тома, Нао и чайный домик нарисованы лучше. Готовые файлы складывай в `design/art/raw/`, в приложение их потом переносит разработчик. Дальше текст по-английски: его читает Antigravity.

# Task for the agent

Generate the images listed below for "Тропа" (The Trail), an app that teaches the board game Go.

- Use only your image generation tool. Do not draw with code, SVG, canvas or Python.
- Save every image to `design/art/raw/` with exactly the file name given below. Skip an image if its file is already there.
- Do not edit, create or delete any other file in the project. Do not commit, push or switch branches: another agent is working in this folder right now.
- One image per entry. No collages, no variants.
- Look at these first and attach them as style references to every image: `design/art/style/toma.png`, `probe-nao.png`, `probe-goro.png`, `mika.png` (people) and `probe-tea.png` (places) from the same folder. Match their style exactly.
- Build each prompt from the entry + its block (PORTRAIT, PLACE, TABLE or COVER) + STYLE.
- Look at every result. If it has text, letters, a frame, outlines, or a background that is not flat in a portrait, generate it once more.
- Work in the order given. If you hit a usage limit, stop and list what is left. Do not substitute anything for the missing images.

## STYLE

Modern flat picture-book illustration. Big, confident, simplified shapes with crisp clean edges. NO outlines, NO ink lines. Every form has a base colour, one flat shadow shape and one small light shape. Light comes from the upper left. Very subtle paper grain. Bright, clean, fresh palette with generous calm empty areas. Friendly, witty, grown-up. Not watercolor, not anime, not Ghibli, not 3D or clay render, not pixel art, not photorealistic, no glossy vector-stock look, no brown vintage tint. No text, letters, numbers, kanji, logos, signatures, borders or frames.

## PORTRAIT

Square 1:1. Head and shoulders, cropped by the bottom edge at mid-chest, slightly turned to the viewer's left, looking at the viewer. The head takes about half of the image height, with clear space above the hair. Simple face: small dark oval eyes, one simple nose shape, clear expression, natural proportions. Background: one perfectly flat solid colour (hex given) with no shadow, gradient, texture or objects.

## PLACE

Wide 16:9 landscape, eye level slightly above the ground. The place sits in the upper two thirds. The bottom quarter is empty flat ground in the given ground colour. A smooth pale road in the given road colour starts at the place and leaves the picture exactly through the centre of the bottom edge. No people. Any signs, cloths and shop fronts are blank.

## TABLE

Wide 16:9, strict top-down view (camera looks straight down). The central 60% of the picture is empty flat surface: a game board will be placed there later. Objects lie only near the left and right edges and corners, some cropped by the edge. Do not draw a game board or a grid.

## COVER

Portrait 3:4. The front of a book cover seen perfectly flat and straight on: only the printed artwork, edge to edge. Do not draw a book, a spine, page edges, a table or a shadow around it. The top 35% is one calm flat area in the given cover colour with nothing on it: a title will be placed there later. The picture lives in the lower two thirds and touches the bottom edge. No text, no Go grid.

## Set 5. Book covers (do these first)

**cover-notes.png** — COVER. A traveller's collection of notes given by friends along a road. Warm yellow-orange cover #F7B23C. In the lower part a loose fan of blank cream paper slips and folded letters in teal, raspberry, pale blue and cream, tucked under a round tea cup, one glossy black and one white Go stone resting on the top slip, a sprig of bamboo leaves entering from the right. Accents deep green #17594A, raspberry #D23B5A, cream #FFF6E3.

**cover-manual.png** — COVER. A calm study book. Deep green cover #17594A. In the lower part a pale winding road climbs from the bottom edge through big rounded layered hills in three greens, on the hills stand a few huge smooth black and white Go stones like boulders with one tiny red-roofed tea house beside them, a big pale yellow sun half hidden behind the farthest hill. Accents cream #FFF6E3, yellow #F6B23C.

## Set 1. Trail characters (first priority)

**fumi.png** — PORTRAIT. Fumi, 45, owner of a fabric shop. Dark hair in a high bun held by a pencil and two pins with coloured heads, sharp amused look, big patterned scarf in raspberry and teal, a measuring tape around the neck. Background #8ED1C2.

**ryoko.png** — PORTRAIT. Ryoko, 23, a student who restores old things. Straight chin-length dark-red hair, large round glasses, a thin brush behind the ear, serious attentive face, grey-green work coat over a white turtleneck. Background #F4C95D.

**enso.png** — PORTRAIT. Enso, 50, a monk. Heavy square stern face, very bushy black eyebrows, eyes closed, wide woven straw hat, ochre and dark-brown robe. Background #A9DCE3.

**zheng.png** — PORTRAIT. Zheng, 45, a sailor from Shanghai. Weathered face, short black beard, navy knitted cap, one gold tooth in a wide storyteller's grin, striped shirt under an open yellow oilskin jacket. Background #6DB7DB.

**soyun.png** — PORTRAIT. So Yun, 30, a mechanic from Busan, once a trainee Go professional. Dark hair in a short ponytail with a shaved side, direct look, oil smudge on the cheek, coral work overalls over a black T-shirt, a wrench on the shoulder. Background #A9DCE3.

**kei.png** — PORTRAIT. Kei, 14, the best pupil of the mountain school and a cocky know-it-all. Chestnut bowl haircut with a tuft sticking up, square dark-blue glasses, a cocky smirk, dark-violet school jumper with a white collar, hugs old books full of coloured bookmarks. Background #A9DCE3.

**aoi.png** — PORTRAIT. Aoi, 48, the school's mentor. Long dark hair with one wide silver streak, quiet questioning half-smile, one eyebrow slightly up, plain lavender turtleneck, chin resting on her hand. Background #8C80D6.

**viktor.png** — PORTRAIT. Viktor, 58, a translator who has lived in the capital for twenty years. Trimmed silver beard, thin rectangular glasses low on the nose, ironic look over the glasses, plum tweed jacket, mustard scarf. Background #E9A9B8.

**shizuka.png** — PORTRAIT. Shizuka, 60, owner of the capital's Go salon. Silver hair in a perfect low knot, straight posture, polite and merciless small smile, black high-collar dress, one black and one white round pearl earring. Background #C9A6E8.

Три профессионала верхнего зала.

**lin.png** — PORTRAIT. Lin, 16, an insei who streams her games. Tousled black hair to the jaw with raspberry tips, two yellow hairpins, a wide mischievous grin, teal and white varsity jacket with a clip-on microphone, holds up a black go stone. Background #CDBDEB.

**leon.png** — PORTRAIT. Leon, 17, an insei from Paris who bets on food. Sandy curls, freckles, a lazy half-smile, dark-green jacket over an ochre hoodie, holds a half-eaten croissant. Background #A9DCE3.

**arata.png** — PORTRAIT. Kaito (the file keeps its old name), 18, the youngest title-holder. Long black hair in a low ponytail with loose strands, straight brows, an intense unblinking look, no smile, navy haori over a white shirt, a closed fan raised in one hand. Background #A9DCE3.

## Set 2. The player

**hero-a.png** — PORTRAIT. The player, option A: early 20s, short curly dark hair, open friendly look, mint-green jacket, backpack straps. Background #FFE08A.

**hero-b.png** — PORTRAIT. The player, option B: early 20s, long copper hair in a loose braid, curious look, dark-blue raincoat, backpack straps. Background #BFE3D0.

**hero-c.png** — PORTRAIT. The player, option C: around 40, short greying hair, light stubble, tired kind eyes, brick-red sweater, backpack straps. Background #BBD7F2.

**hero-d.png** — PORTRAIT. The player, option D: around 60, white wavy hair to the chin, lively smile, big green glasses, patterned violet cardigan, backpack straps. Background #FFC9A8.

**hero-e.png** — PORTRAIT. The player, option E: a girl of about 12, two black buns, a cheerful smile, yellow jacket, backpack straps. Background #CDBDEB.

**hero-f.png** — PORTRAIT. The player, option F: a Black man in his 20s, short locs tied up, small beard, calm look, coral hoodie, backpack straps. Background #A9DCE3.

**hero-g.png** — PORTRAIT. The player, option G: a young woman, 20 to 24, long wavy dark-chestnut hair over one shoulder, light freckles, warm smile, sage-green cardigan over a white tee, backpack straps. Background #CDBDEB.

**hero-h.png** — PORTRAIT. The player, option H: a man in his 30s, big ginger beard, green knitted beanie, red checked shirt, backpack straps. Background #A9DCE3.

**hero-i.png** — PORTRAIT. The player, option I: an Indian man of about 65, wavy grey hair, a big handlebar moustache, olive waistcoat, white shirt, backpack straps. Background #CDBDEB.

**hero-j.png** — PORTRAIT. The player, option J: a young woman, 20 to 24, very long straight black hair, a sly friendly smile, crimson track jacket with white stripes, backpack straps. Background #CDBDEB.

**hero-k.png** — PORTRAIT. The player, option K: a boy of about 10, buzz cut, a gap-toothed grin, blue scarf, red puffer vest, backpack straps. Background #CDBDEB.

**hero-l.png** — PORTRAIT. The player, option L: a punk woman in her 20s, asymmetric turquoise hair with a shaved side, dark lipstick, black leather jacket, backpack straps. Background #FFE9A8.

**hero-m.png** — PORTRAIT. The player, option M: a young man, 20 to 24, tousled ash-blond hair, grey-blue eyes, a confident half-smile, navy bomber jacket over a white tee, backpack straps. Background #CDBDEB.

**hero-n.png** — PORTRAIT. The player, option N: a young Black woman, 20 to 24, big curly hair, small gold hoops, a bright smile, mustard turtleneck, backpack straps. Background #A9DCE3.

**hero-o.png** — PORTRAIT. The player, option O: a young Korean man, 20 to 24, black curtain-parted hair, one silver earring, cream turtleneck under a charcoal coat, backpack straps. Background #A9DCE3.

**hero-p.png** — PORTRAIT. The player, option P: a young woman, 20 to 24, a high ponytail of dusty-pink hair with a fringe, a playful smile, sky-blue windbreaker, backpack straps. Background #FFE9A8.

**hero-q.png** — PORTRAIT. The player, option Q: a young Latino man, 20 to 24, wavy dark-brown hair half tied up, light stubble, a bright smile, open olive shirt over a white tee, backpack straps. Background #A9DCE3.

## Set 3. Districts

**place-market.png** — PLACE. An old covered market at noon. Rows of stalls with big striped awnings in teal, raspberry and white, rolls of fabric, crates of persimmons and lemons, a red courier bicycle leaning on a post, strings of small blank flags. Sky #BDE6F2, ground sunny yellow #FFD77A, second ground #FBC255, road #FFF4D9, accents raspberry #D23B5A and teal #16787A.

**place-temple.png** — PLACE. A small quiet temple in a tall bamboo grove after rain. Dark-green sweeping roof, white walls, stone steps, a round stone water basin, thick bamboo trunks as big vertical shapes on both sides, a few puddles. Sky #D9EFE6, ground #8FCBA6, second ground #74B891, road #E3F1DC, accents deep green #17594A and yellow #F6B23C.

**place-port.png** — PLACE. A working harbour at golden hour. Two chunky fishing boats, a coral-red crane, stacked blank colourful crates, a small white lighthouse, calm water made of big flat shapes. Sky #FFD3B0, water #7ABBD6, ground #9BD0E4, road (a wooden pier) #F3EBDD, accents navy #124B74 and coral #FF6F4E.

**place-school.png** — PLACE. A mountain school at dusk in light snow. A long two-storey wooden school with rows of warm windows and a small clock tower without numbers, big faceted mountains, a cable-car cabin on a wire, snowy pine trees as simple cones. Sky pink #F5B8C4 to lavender, ground #CFCBEF, second ground #B5AFE2, road #FAF8FF, accents violet #4A3D94 and orange #F08A4B.

**place-salon.png** — PLACE. The capital at night. An elegant corner building with a glowing round window on the upper floor and a small awning, tall simple city blocks with a few lit windows behind it, wet street reflections as flat shapes, a big pale moon, a tram stop. Sky #1B1440, ground #33235A, second ground #422E70, road #6B54A3, accents warm light #FFC65C and pink #FF8FA3.

Новая палитра салона.

**place-salon.png** — PLACE. The capital at night. An elegant corner building of dark brick with a glowing round window on the upper floor and a small wine-red awning, tall simple city blocks with a few lit windows behind it, a tram stop on the right, a big pale moon in the open sky. The road starts exactly at the horizontal centre of the image and widens evenly and symmetrically towards the bottom edge, no wider than one third of the image there. Sky #1D1840, ground ink navy #26265A, second ground #2F306B, road dusty mauve #7A6399, accents warm light #FFC65C and wine #8E2F56. No violet ground.

**place-hall.png** — PLACE. The same corner building seen from its roof terrace just before dawn. A large wooden table with a Go board stands by tall arched windows on the left, paper lanterns are going out, low city roofs lie below, a coral strip of light on the horizon, the last stars above. A stone terrace path starts exactly at the horizontal centre and widens evenly towards the bottom edge, no wider than one third of the image there. Sky #1D1840 fading to coral #FF9F6B at the horizon, ground #2B4168, second ground #345078, path rose-beige #B98A93, accents ivory #F2DCC4.

## Set 4. Tables

**table-tea.png** — TABLE. A pale green tatami-like woven mat with one indigo border line. Left: a round teapot and two cups with green tea. Right: a small plate with three rice sweets, an indigo folded cloth. Mat #DDE8B9, accents #2F4B9B and #F2603C.

**table-market.png** — TABLE. A bright raspberry tablecloth with a thin teal stripe near the edge. Left: spools of thread, round pin cushion, scissors. Right: three persimmons, a paper bag, a measuring tape. Cloth #D9506A, accents #16787A and #FFD77A.

**table-temple.png** — TABLE. Flat raked pale sand with soft wide curved lines near the edges, moss islands and round grey stones in the corners, bamboo leaves entering from the upper right. Sand #E6EBDD, moss #74B891, deep green #17594A.

**table-port.png** — TABLE. Pale blue-grey painted pier planks. Left: a coil of thick rope, an anchor-shaped iron hook. Right: a tin mug, two shells, a corner of a coral life ring. Planks #BFDCE6, accents #124B74 and #FF6F4E.

**table-night.png** — TABLE. A deep violet velvet tabletop at night with one soft round pool of warm lamp light in the middle. Left: a brass lamp foot, a closed fan. Right: a small glass with an amber drink, a string of pearls. Velvet #3A2A66, light #6B54A3, accent #FFC65C.

**table-dawn.png** — TABLE. A dark blue lacquered tabletop by a tall window before dawn, one soft coral band of first light falling across it. Left: a closed folding fan, a thin stack of game records. Right: a small white coffee cup, a brass key. Lacquer #314872, light #527099, accents #FF9F6B and #F2DCC4.

**table-pond.png** — TABLE. A clear shallow garden pond seen from directly above: flat turquoise water with a few big soft ripples, lily pads and pink water lilies along the edges, four orange-and-white koi near the left and right sides, a few round stones in the corners. Water #6CC5C1, deep water #4AA9AD, lily pads #5DA56B, koi #FF7A45.

---

Разработчику: готовые файлы переносит в приложение `node design/art/build.mjs`.
