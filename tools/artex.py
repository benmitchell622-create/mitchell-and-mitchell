"""An Artex ceiling, bare and half skimmed. python artex.py PHOTODIR OUTDIR
artex.jpg: commons.wikimedia.org/wiki/File:Asbestos_ceiling.jpg by TurboForce, CC BY-SA 3.0 (credit it, and these edits carry the same licence).
plasterer.jpg: commons.wikimedia.org/wiki/File:Plasterer_at_work_on_a_wall_arp.jpg by Adrian Pingstone, public domain."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
S, O = map(Path, sys.argv[1:3]); W, H = 1920, 1440
im = lambda f: Image.open(S / f).convert('RGB')
arr = lambda m: np.asarray(m, np.float32)
def blur(a, r): return arr(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)))
rng = np.random.default_rng(4)
def noise(w, h): return arr(Image.fromarray((rng.random((h, w)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)) / 255 - .5
# Artex: painted white, light evened out, ridges a touch stronger
a = arr(im('artex.jpg').resize((W, H))).mean(-1); d = a - blur(a, 60); art = np.clip(212 + noise(3, 3) * 14 + d * 1.7, 0, 255)
A = art[..., None] * np.array([1., .985, .95])
# fresh skim: the clean part of the real plastered wall, stretched over the frame
p = im('plasterer.jpg').crop((20, 520, 400, 805)).resize((W, H), Image.LANCZOS); fine = arr(im('plasterer.jpg').crop((20, 700, 520, 1075)).resize((W, H), Image.LANCZOS))
soft = lambda a, r: arr(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(r)))
P = soft(arr(p), 40) + (soft(fine, 5) - soft(fine, 40)) * 1.1; P = P / P.mean((0, 1)) * np.array([182, 143, 113])
# broad passes of the trowel: long shallow arcs, each with a faint line where the blade's edge ran
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); marks = np.zeros((H, W), np.float32)
for cx, cy, r0 in ((-500, 1900, 900), (-300, 2300, 1500), (200, -900, 1300), (-900, 500, 1300)):
    r = np.hypot(xx - cx, yy - cy) + noise(4, 4) * 60; q = (r - r0) / 330; f = q - np.floor(q); fade = np.clip(noise(5, 5) * 3 + .4, 0, 1)
    marks += ((f - .5) * 5 - np.exp(-(f * 330 / 3) ** 2) * 13 + np.exp(-((f * 330 - 7) / 4) ** 2) * 8) * fade
P = P + marks[..., None] * 1.5 + noise(5, 4)[..., None] * 26 + rng.normal(0, 1.6, (H, W, 1))
# how thick the skim is: full on the left, running out along a ragged trowel edge, with the ridges showing through last
x, y = np.meshgrid(np.linspace(0, 1, W), np.linspace(0, 1, H))
edge = .60 + .10 * np.sin(y * 4.2 + .6) + noise(4, 7) * .16 + noise(40, 60) * .035 + noise(150, 200) * .02
t = (edge - x) * 9 - d / 26; k = np.clip(t * 3.2, 0, 1); m = blur(k * 255, 1) / 255
lip = np.clip(blur(k * 255, 3) / 255 - np.roll(np.roll(blur(k * 255, 3) / 255, 5, 1), 4, 0), -1, 1)
ghost = np.clip(1 - (edge - x) * 9, 0, 1) * d * .35  # swirls just show where the coat is thin
C = A * (1 - m[..., None]) + (P + ghost[..., None]) * m[..., None]; C = C + lip[..., None] * 55
shade = np.clip(np.roll(np.roll(m, 7, 1), 6, 0) - m, 0, 1); C = C * (1 - shade[..., None] * .34)
for n, v in (('artex-before', A), ('artex-after', C)): Image.fromarray(np.clip(v, 0, 255).astype('uint8')).save(O / f'{n}.png')
