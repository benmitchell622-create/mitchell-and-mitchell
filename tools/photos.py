"""Crops the stock photos the site uses. python photos.py PHOTODIR EDITSDIR
Photos come from pexels.com/photo/NUMBER under the Pexels licence (free for business use, no credit needed)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
S, E = map(Path, sys.argv[1:3]); O = Path(__file__).resolve().parents[1] / 'static/img'
def put(src, name, w, h, cx=.5, cy=.5, zoom=1., q=66):
    m = (src if isinstance(src, Image.Image) else Image.open(src)).convert('RGB'); W, H = m.size; r = w / h; cw = min(W, H * r) / zoom; ch = cw / r
    x = min(max(W * cx - cw / 2, 0), W - cw); y = min(max(H * cy - ch / 2, 0), H - ch); m.crop((round(x), round(y), round(x + cw), round(y + ch))).resize((w, h), Image.LANCZOS).save(O / f'{name}.webp', quality=q, method=6)
P = lambda i: S / f'{i}.jpg'
# cards and page headers, 900 x 1160
for n, i, *a in (('silicone', 5563473, .42, .5), ('monocouche', 1115804, .5, .5), ('lime', 171187, .62, .5), ('sand-cement', 38561968, .4, .5), ('repair', 18321395), ('smooth', 6944875),
    ('mixing', 6474131), ('hastings', 31883566, .6, .5), ('rye', 5328312), ('lewes', 32158624), ('seaford', 20026117, .3, .5), ('eastbourne', 31413681), ('brighton', 5596562, .48, .5)):
    put(P(i), n, 900, 1160, *a, q=42 if n in ('rye', 'lewes', 'seaford', 'hastings', 'brighton') else 62)
for n in ('before', 'after'):
    put(E / f'room-{n}.png', f'room-{n}', 1600, 1000, q=62); put(E / f'house-{n}.png', f'house-{n}', 1600, 900, q=64); put(E / f'house-{n}.png', f'gable-{n}', 900, 1160, .84, .5)
# the plasterer with a hawk and trowel, and the Artex ceiling (see artex.py for where both came from)
def cut(n, x, y, w, size, q=66): m = Image.open(S / 'plasterer.jpg').convert('RGB'); m.crop((x, y, x + w, y + round(w * size[1] / size[0]))).resize(size, Image.LANCZOS).save(O / f'{n}.webp', quality=q, method=6)
C = (900, 1160); cut('skim', 380, 60, 1050, C); cut('trowel', 290, 140, 760, C); cut('hands', 500, 620, 619, C); cut('q-skim', 330, 90, 1150, (560, 360))
put(E / 'artex-after.png', 'ceiling', *C, .62, .5, q=60); put(E / 'artex-before.png', 'artex', *C, .62, .5, q=50); put(E / 'artex-after.png', 'q-ceiling', 560, 360, .7, .3, 1.15)
# rough walls that wipe away on the service cards
for n, i, *a in (('rough-a', 14990894), ('rough-b', 20537493), ('rough-c', 18841688), ('rough-d', 14990899)): put(P(i), n, 540, 696, *a, q=52)
# price guide buttons
for n, i, *a in (('q-boards', 5493663), ('q-lime', 171187), ('q-repair', 18321395, .5, .4)): put(P(i), n, 560, 360, *a)
put(E / 'house-after.png', 'q-render', 560, 360)
# colour picker: the same house with its walls taken to white, plus the shape of the walls
h = np.asarray(Image.open(E / 'house-after.png').convert('RGB'), np.float32) / 255; k = Image.open(E / 'house-mask.png').getchannel('A'); a = np.asarray(k, np.float32)[..., None] / 255
w = np.clip(h.mean(-1, keepdims=True) / .84, 0, 1); p = Image.fromarray(((h * (1 - a) + w * a) * 255).astype('uint8')); T = (1200, 676); p.resize(T, Image.LANCZOS).save(O / 'house-plain.webp', quality=68, method=6)
c = Image.new('RGBA', T, (0, 0, 0, 255)); c.putalpha(k.resize(T, Image.LANCZOS)); c.save(O / 'house-mask.webp', quality=40, alpha_quality=80, method=6)
