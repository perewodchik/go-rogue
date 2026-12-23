"""Готовит картинки: python design/concepts/tropa/tools/build-art.py

art/raw/*.png  →  art/*.webp. У портретов убирается ровный фон, сцены и места просто сжимаются.
Пока картинки нет, приложение показывает рисунок с тем же именем из art/draw/*.svg (tools/draw.mjs).
Список того, что откуда брать, пишется в js/data/art.js.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parent.parent
RAW, OUT, DRAW = ROOT / 'art/raw', ROOT / 'art', ROOT / 'art/draw'
RENAME = {'probe-nao': 'nao', 'probe-goro': 'goro', 'probe-tea': 'place-tea'}

HOLES = {'nao': [(285, 665)]}  # просветы внутри фигуры, до которых заливка от края не доходит

def cutout(im, holes=()):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    edge = np.concatenate([a[:40].reshape(-1, 3), a[:300, :30].reshape(-1, 3), a[:300, -30:].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    d = np.sqrt(((a - bg) ** 2).sum(2))
    alpha = np.clip((d - 16) / 34, 0, 1)
    # Фон только то, что связано с краем: румянец и блики похожего цвета остаются на лице.
    m = Image.fromarray(np.where(d < 34, 255, 0).astype('uint8')).copy()
    w, h = m.size
    for x, y in [(x, 0) for x in range(0, w, 16)] + [(q, y) for y in range(0, h, 16) for q in (0, w - 1)]:
        if m.getpixel((x, y)) == 255:
            ImageDraw.floodfill(m, (x, y), 128)
    for q in holes:
        ImageDraw.floodfill(m, q, 128)
    out = Image.fromarray(np.where(np.asarray(m) == 128, 255, 0).astype('uint8')).filter(ImageFilter.MaxFilter(7))
    alpha = np.where(np.asarray(out) > 0, alpha, 1)[..., None]
    rgb = np.where(alpha > .02, (a - (1 - alpha) * bg) / np.maximum(alpha, .02), a)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha[..., 0] * 255]).astype('uint8'), 'RGBA'), bg

def main():
    done, small = {}, {}  # small: лица для кружков, 208 px
    for f in sorted(RAW.glob('*.png')):
        name = RENAME.get(f.stem, f.stem)
        im = Image.open(f)
        if name.startswith(('place-', 'table-')):
            im.convert('RGB').save(OUT / f'{name}.webp', quality=88, method=6)
        else:
            c, bg = cutout(im, HOLES.get(name, ()))
            c.resize((768, 768), Image.LANCZOS).save(OUT / f'{name}.webp', quality=88, method=6)
            (OUT / 's').mkdir(exist_ok=True)
            c.resize((208, 208), Image.LANCZOS).save(OUT / 's' / f'{name}.webp', quality=90, method=6)
            small[name + '@s'] = f'art/s/{name}.webp'
        done[name] = f'art/{name}.webp'
    art = {f.stem: f'art/draw/{f.name}' for f in sorted(DRAW.glob('*.svg'))}
    drawn = sorted(set(art) - set(done))
    art.update(done)
    art.update(small)
    (ROOT / 'js/data/art.js').write_text('// Собран: tools/build-art.py. Имя картинки → файл\nTropa.art = ' + json.dumps(art, ensure_ascii=False, indent=1) + ';\n', encoding='utf8')
    print(len(done), 'картинок,', 'ещё нарисованы кодом:', ', '.join(drawn) or 'ничего')

main()
